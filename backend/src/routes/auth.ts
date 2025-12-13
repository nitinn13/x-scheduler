import express, { type Request, type Response } from "express";
import crypto from "crypto";
import axios from "axios";
import jwt from "jsonwebtoken";

const authRouter = express.Router();

/**
 * STEP 1: Start OAuth
 */
authRouter.get("/x", (req: Request, res: Response) => {
  // Generate state + PKCE
  const state = crypto.randomBytes(16).toString("hex");
  const verifier = crypto.randomBytes(32).toString("hex");

  // PKCE (plain is allowed by X)
  const challenge = verifier;

  const authUrl = new URL("https://twitter.com/i/oauth2/authorize");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", process.env.X_CLIENT_ID!);
  authUrl.searchParams.set("redirect_uri", process.env.X_REDIRECT_URI!);
  authUrl.searchParams.set(
    "scope",
    "tweet.read tweet.write users.read offline.access"
  );
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "plain");

  // Store PKCE + state in cookies (localhost-safe)
  res.cookie("pkce_verifier", verifier, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
  });

  res.cookie("oauth_state", state, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
  });

  res.redirect(authUrl.toString());
});

/**
 * STEP 2: OAuth Callback
 */
authRouter.get("/x/callback", async (req: Request, res: Response) => {
  const { code, state } = req.query;

  if (!code || !state) {
    return res.status(400).send("Missing code or state");
  }

  if (state !== req.cookies.oauth_state) {
    return res.status(403).send("Invalid OAuth state");
  }

  const verifier = req.cookies.pkce_verifier;
  if (!verifier) {
    return res.status(400).send("Missing PKCE verifier");
  }

  try {
    // Exchange code for access token
    const tokenRes = await axios.post(
      "https://api.twitter.com/2/oauth2/token",
      new URLSearchParams({
        code: code as string,
        grant_type: "authorization_code",
        client_id: process.env.X_CLIENT_ID!,
        redirect_uri: process.env.X_REDIRECT_URI!,
        code_verifier: verifier,
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization:
            "Basic " +
            Buffer.from(
              `${process.env.X_CLIENT_ID}:${process.env.X_CLIENT_SECRET}`
            ).toString("base64"),
        },
      }
    );

    const { access_token } = tokenRes.data;

    // Fetch X user
    const userRes = await axios.get(
      "https://api.twitter.com/2/users/me",
      {
        headers: {
          Authorization: `Bearer ${access_token}`,
        },
      }
    );

    const xUser = userRes.data.data;

    // Create session JWT
    const sessionToken = jwt.sign(
      { userId: xUser.id },
      process.env.JWT_SECRET!,
      { expiresIn: "7d" }
    );

    // Cleanup temp cookies
    res.clearCookie("pkce_verifier", { path: "/" });
    res.clearCookie("oauth_state", { path: "/" });

    // Auth cookie (localhost-safe)
    res.cookie("auth", sessionToken, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
    });

    res.redirect("http://localhost:3000/dashboard");
  } catch (err) {
    console.error("OAuth error:", err);
    res.redirect("http://localhost:3000/?auth=error");
  }
});

/**
 * Logout
 */
authRouter.post("/logout", (_req: Request, res: Response) => {
  res.clearCookie("auth", { path: "/" });
  res.sendStatus(200);
});

export default authRouter;

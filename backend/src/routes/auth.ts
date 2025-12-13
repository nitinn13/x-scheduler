import express, { type Request, type Response } from "express";
import crypto from "crypto";
import axios from "axios";
import jwt from "jsonwebtoken";


const authRouter = express.Router();

authRouter.get("/x", (req: Request, res: Response) => {
  const state = crypto.randomBytes(16).toString("hex");

  // PKCE
  const verifier = crypto.randomBytes(32).toString("hex");
  const challenge = verifier; 

  const url = new URL("https://twitter.com/i/oauth2/authorize");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", process.env.X_CLIENT_ID!);
  url.searchParams.set("redirect_uri", process.env.X_REDIRECT_URI!);
  url.searchParams.set(
    "scope",
    "tweet.read tweet.write users.read offline.access"
  );
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "plain");

  res.cookie("pkce_verifier", verifier, {
    httpOnly: true,
    secure: false, 
    sameSite: "lax",
  });

  res.cookie("oauth_state", state, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
  });

  res.redirect(url.toString());
});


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

  const { access_token, refresh_token, expires_in } = tokenRes.data;

  const userRes = await axios.get("https://api.twitter.com/2/users/me", {
    headers: {
      Authorization: `Bearer ${access_token}`,
    },
  });

  const xUser = userRes.data.data;

  const token = jwt.sign(
    { userId: xUser.id },
    process.env.JWT_SECRET!,
    { expiresIn: "7d" }
  );

  res.clearCookie("pkce_verifier");
  res.clearCookie("oauth_state");

  res.cookie("auth", token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
  });

  res.redirect("http://localhost:3000/dashboard");
});


authRouter.post("/logout", (req: Request, res: Response) => {
    res.clearCookie("auth");
    res.sendStatus(200);
});
export default authRouter;


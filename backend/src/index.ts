import express from "express";
import dotenv from "dotenv";
import authRouter from "./routes/auth.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import requireAuth from "./middleware/middleware.js";



dotenv.config();

const app = express();

app.use(express.json())
app.use(cookieParser());



app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);


app.get("/", (req, res) => {
  res.send("Working fine!");
});
app.get("/me", requireAuth, (req, res) => {
  res.json({
    userId: req.user,
  });
});

app.use("/auth", authRouter)


app.listen(4000, () => {
  console.log("Server running on port 4000");
});


"use client";

import { useState } from "react";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    return (
        <div className="login-page">
            

           

            <div className="login-box">
                <h1>💊 MediConnect</h1>
                <h2>Welcome Back!</h2>
                <p>Login to your Pharmacy Account</p>

                <form onSubmit={(e) => {
                    e.preventDefault();
                    window.location.href = "/home";
                }}>
                    <label>Email Address</label>
                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label>Password</label>
                    <input
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <button type="submit">Login</button>
                </form>

                <p className="login-footer">
                    Don't have an account? <a href="#">Create Account</a>
                </p>
            </div>
        </div>
    );
}

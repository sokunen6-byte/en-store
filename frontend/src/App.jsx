import React from "react";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import ToastContainer from "./components/ToastContainer/ToastContainer";
import "./App.css";

/**
 * Root Application Component
 * Clean architecture delegating layout & routing to dedicated modules
 */
export default function App() {
  return (
    <BrowserRouter>
      <div className="app-container">
        <AppRoutes />
        <ToastContainer />
      </div>
    </BrowserRouter>
  );
}

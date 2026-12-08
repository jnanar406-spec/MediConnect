import "./globals.css";
import PageNavigation from "../components/PageNavigation";

export const metadata = {
  title: "MediConnect",
  description:
    "Smart Inventory and Collaborative Stock Management System for Pharmacies.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <PageNavigation />
        {children}
      </body>
    </html>
  );
}
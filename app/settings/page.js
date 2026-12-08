"use client";

import { useState } from "react";

export default function SettingsPage() {
  const [notifications, setNotifications] = useState(true);
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [expiryAlerts, setExpiryAlerts] = useState(true);
  const [reminderDays, setReminderDays] = useState("30");
  const [message, setMessage] = useState("");

  function handleSave(event) {
    event.preventDefault();
    setMessage("Settings updated for this session.");
  }

  return (
    <main className="settings-page">
      <header className="settings-header">
        <p className="settings-eyebrow">MEDICONNECT / PREFERENCES</p>
        <h1>Settings</h1>
        <p>Manage your application preferences and alert options.</p>
      </header>

      <form onSubmit={handleSave}>
        <section className="settings-section">
          <div className="settings-section-heading">
            <h2>Notifications</h2>
            <p>Choose which notifications you want to see.</p>
          </div>

          <div className="settings-option">
            <div>
              <strong>Enable notifications</strong>
              <p>Turn application notifications on or off.</p>
            </div>
            <input
              type="checkbox"
              checked={notifications}
              onChange={(event) => setNotifications(event.target.checked)}
            />
          </div>

          <div className="settings-option">
            <div>
              <strong>Low stock alerts</strong>
              <p>Get notified when medicine stock is running low.</p>
            </div>
            <input
              type="checkbox"
              checked={lowStockAlerts}
              disabled={!notifications}
              onChange={(event) => setLowStockAlerts(event.target.checked)}
            />
          </div>

          <div className="settings-option">
            <div>
              <strong>Expiry alerts</strong>
              <p>Get notified about expired and soon-to-expire batches.</p>
            </div>
            <input
              type="checkbox"
              checked={expiryAlerts}
              disabled={!notifications}
              onChange={(event) => setExpiryAlerts(event.target.checked)}
            />
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-heading">
            <h2>Inventory Preferences</h2>
            <p>Configure the expiry reminder period.</p>
          </div>

          <div className="settings-form-group">
            <label htmlFor="reminder-days">
              Expiry warning period
            </label>
            <select
              id="reminder-days"
              value={reminderDays}
              onChange={(event) => setReminderDays(event.target.value)}
            >
              <option value="7">7 days before expiry</option>
              <option value="15">15 days before expiry</option>
              <option value="30">30 days before expiry</option>
              <option value="60">60 days before expiry</option>
              <option value="90">90 days before expiry</option>
            </select>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-heading">
            <h2>Application Information</h2>
            <p>Basic information about the current application.</p>
          </div>

          <div className="settings-info-row">
            <span>Application</span>
            <strong>MediConnect</strong>
          </div>

          <div className="settings-info-row">
            <span>Version</span>
            <strong>1.0.0</strong>
          </div>

          <div className="settings-info-row">
            <span>Platform</span>
            <strong>Web Application</strong>
          </div>
        </section>

        <div className="settings-actions">
          <button type="submit" className="settings-save-button">
            Save Preferences
          </button>
          {message && (
            <p className="settings-success" role="status">
              {message}
            </p>
          )}
        </div>
      </form>

      <p className="settings-note">
        These preferences are currently maintained only during this
        session. Persistent settings will require backend integration.
      </p>
    </main>
  );
}
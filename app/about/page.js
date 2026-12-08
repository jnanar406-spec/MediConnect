export default function AboutPage() {
  const features = [
    {
      number: "01",
      title: "Inventory Management",
      description:
        "Manage medicine records, batches and stock quantities in one place.",
    },
    {
      number: "02",
      title: "Expiry Monitoring",
      description:
        "Track medicine expiry dates and identify expired or soon-to-expire batches.",
    },
    {
      number: "03",
      title: "Pharmacy Collaboration",
      description:
        "Check medicine availability across pharmacies and manage stock transfer requests.",
    },
    {
      number: "04",
      title: "Demand Prediction",
      description:
        "Use historical sales and inventory information to support medicine demand forecasting.",
    },
    {
      number: "05",
      title: "Medicine Scanner",
      description:
        "Prepare medicine package images for extracting important medicine details through OCR.",
    },
  ];

  return (
    <main className="about-page">
      <header className="about-header">
        <p className="about-eyebrow">MEDICONNECT / ABOUT</p>
        <h1>About MediConnect</h1>
        <p>
          Making pharmacy inventory management more organized,
          connected and efficient.
        </p>
      </header>

      <section className="about-intro">
        <div className="about-intro-content">
          <span className="about-label">OUR PROJECT</span>
          <h2>Connecting pharmacies through smarter inventory management.</h2>
          <p>
            MediConnect is a smart inventory and collaborative stock
            management system designed for pharmacies. It brings
            medicine inventory tracking, expiry monitoring and
            pharmacy-to-pharmacy stock coordination together in
            one platform.
          </p>
          <p>
            The project also explores demand forecasting and OCR-based
            medicine information extraction to support better
            inventory management.
          </p>
        </div>

        <div className="about-highlight">
          <div className="about-highlight-logo">M</div>
          <h3>MediConnect</h3>
          <p>Smart Inventory & Collaborative Stock Management</p>
        </div>
      </section>

      <section className="about-purpose">
        <div>
          <span className="about-label">OUR PURPOSE</span>
          <h2>Why MediConnect?</h2>
        </div>
        <p>
          Managing medicine stock involves keeping track of quantities,
          expiry dates and availability. MediConnect aims to bring
          these activities into a centralized system and make
          coordination between pharmacies easier.
        </p>
      </section>

      <section className="about-features">
        <div className="about-section-heading">
          <span className="about-label">WHAT WE OFFER</span>
          <h2>Key Features</h2>
          <p>
            A collection of tools designed to support everyday
            pharmacy inventory operations.
          </p>
        </div>

        <div className="about-feature-grid">
          {features.map((feature) => (
            <article className="about-feature-card" key={feature.number}>
              <span className="about-feature-number">
                {feature.number}
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-vision">
        <span className="about-label">OUR VISION</span>
        <h2>
          Better inventory visibility. Better coordination.
          Smarter pharmacy management.
        </h2>
        <p>
          Our goal is to explore how technology can help pharmacies
          manage resources more effectively through connected
          information and intelligent tools.
        </p>
      </section>

      <footer className="about-footer">
        <strong>MediConnect</strong>
        <p>
          Smart Inventory and Collaborative Stock Management System
        </p>
      </footer>
    </main>
  );
}
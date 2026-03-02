import React from 'react';
import { Link } from 'react-router-dom';

const Privacy: React.FC = () => {
  return (
    <div className="min-h-screen bg-background py-16 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Privacy Policy</h1>
          <p className="text-foreground-secondary">Last updated: March 3, 2026</p>
        </div>

        <div className="space-y-8 text-foreground-secondary leading-relaxed">
          <p>
            tecbron AI ("we", "our", or "us") respects your privacy. This policy explains what information we collect and how we use it when you use our service.
          </p>

          {/* Information We Collect */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">1. Information We Collect</h2>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground-primary mb-2">Information you provide</h3>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Email address and account details</li>
                  <li>Prompts, design inputs, and generated outputs</li>
                  <li>Payment details (processed securely via Stripe — we do not store card information)</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-foreground-primary mb-2">Information collected automatically</h3>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Usage data (how you use the product)</li>
                  <li>Device information (browser, IP address)</li>
                  <li>Essential cookies for login and session management</li>
                </ul>
              </div>
            </div>
          </section>

          {/* How We Use Information */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">2. How We Use Information</h2>

            <p>We use your information to:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Provide and operate the service</li>
              <li>Process payments and manage subscriptions</li>
              <li>Generate code from your inputs</li>
              <li>Improve performance and reliability</li>
              <li>Respond to support requests</li>
            </ul>
          </section>

          {/* AI Processing */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">3. AI Processing</h2>

            <ul className="list-disc pl-6 space-y-2">
              <li>Your prompts and generated outputs may be processed by third-party AI providers to deliver the service.</li>
              <li><strong>We do not use your data to train our own models.</strong></li>
              <li>Your designs, prompts, and generated code remain yours.</li>
            </ul>
          </section>

          {/* Third Parties */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">4. Third Parties</h2>

            <p>We may share necessary data with trusted providers such as:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Stripe (payments)</li>
              <li>Supabase (infrastructure)</li>
              <li>AI model providers</li>
            </ul>
            <p className="mt-3"><strong>We do not sell your personal data.</strong></p>
          </section>

          {/* Data Retention */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">5. Data Retention</h2>

            <ul className="list-disc pl-6 space-y-2">
              <li>We retain your data while your account is active.</li>
              <li>You may delete your account at any time.</li>
            </ul>
          </section>

          {/* Security */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">6. Security</h2>

            <ul className="list-disc pl-6 space-y-2">
              <li>We use standard security practices to protect your data.</li>
              <li>However, no system can guarantee absolute security.</li>
            </ul>
          </section>

          {/* Your Rights */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">7. Your Rights</h2>

            <p>You may request access or deletion of your data by contacting us.</p>
          </section>

          {/* Contact */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">8. Contact</h2>

            <p>For any privacy-related questions, contact:</p>
            <div className="bg-background-card border border-border rounded-lg p-6 mt-4">
              <p>
                <a href="mailto:mohanlmos@gmail.com" className="text-primary hover:underline">mohanlmos@gmail.com</a>
              </p>
            </div>
          </section>

          {/* Back to Home */}
          <div className="pt-12 border-t border-border">
            <Link to="/" className="text-primary hover:underline font-medium">
              ← Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Privacy;

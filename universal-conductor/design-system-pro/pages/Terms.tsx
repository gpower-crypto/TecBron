import React from 'react';
import { Link } from 'react-router-dom';

const Terms: React.FC = () => {
  return (
    <div className="min-h-screen bg-background py-16 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Terms of Service</h1>
          <p className="text-foreground-secondary">Last updated: March 3, 2026</p>
        </div>

        <div className="space-y-8 text-foreground-secondary leading-relaxed">
          <p>
            Welcome to tecbron AI. By creating an account or using our service, you agree to these Terms. If you do not agree, do not use the service.
          </p>

          {/* Accounts */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">1. Accounts</h2>

            <ul className="list-disc pl-6 space-y-2">
              <li>You must be at least 18 years old.</li>
              <li>You are responsible for your account and all activity under it.</li>
              <li>Keep your login credentials secure.</li>
              <li>We may suspend or terminate accounts that violate these Terms.</li>
            </ul>
          </section>

          {/* The Service */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">2. The Service</h2>

            <ul className="list-disc pl-6 space-y-2">
              <li>tecbron AI provides AI-powered code generation from text prompts or design inputs.</li>
              <li>We may update, modify, or discontinue features at any time.</li>
              <li>We do not guarantee uninterrupted or error-free service.</li>
            </ul>
          </section>

          {/* Subscriptions and Credits */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">3. Subscriptions and Credits</h2>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground-primary mb-2">Plans</h3>
                <ul className="list-disc pl-6 space-y-2">
                  <li><strong>Free Tier:</strong> One-time signup credits.</li>
                  <li><strong>Builder Tier:</strong> Monthly subscription that includes monthly credits.</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-foreground-primary mb-2">Billing</h3>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Payments are processed via Stripe.</li>
                  <li>Subscriptions renew automatically unless canceled.</li>
                  <li>Credits reset each billing cycle and do not roll over.</li>
                  <li>Unused credits expire at the end of the cycle.</li>
                  <li>Credits are non-refundable except where required by law.</li>
                  <li>You may cancel anytime. Cancellation takes effect at the end of your billing period.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Acceptable Use */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">4. Acceptable Use</h2>

            <p>You agree not to:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Use the service unlawfully</li>
              <li>Attempt to hack, reverse engineer, or abuse the system</li>
              <li>Resell or share account access</li>
              <li>Generate harmful, malicious, or infringing content</li>
              <li>Manipulate billing or credit systems</li>
            </ul>
            <p className="mt-3">We may terminate accounts for violations.</p>
          </section>

          {/* Intellectual Property */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">5. Intellectual Property</h2>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground-primary mb-2">Your Content</h3>
                <ul className="list-disc pl-6 space-y-2">
                  <li>You retain ownership of your prompts, designs, and generated code.</li>
                  <li>You grant us a limited license to process your content solely to provide the service.</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-foreground-primary mb-2">Generated Code</h3>
                <p>You may use generated code commercially, modify it, and distribute it without attribution.</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-foreground-primary mb-2">Our Technology</h3>
                <p>The tecbron AI platform, branding, and underlying systems remain our property.</p>
              </div>
            </div>
          </section>

          {/* Third-Party Services */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">6. Third-Party Services</h2>

            <ul className="list-disc pl-6 space-y-2">
              <li>We may integrate with third-party providers (such as payment processors and AI model providers).</li>
              <li>We are not responsible for third-party services or outages.</li>
            </ul>
          </section>

          {/* Disclaimers */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">7. Disclaimers</h2>

            <p>The service is provided "as is" and "as available."</p>

            <p className="mt-3">We do not guarantee:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Generated code will be error-free</li>
              <li>Outputs will match designs perfectly</li>
              <li>The service will always be available</li>
            </ul>

            <p className="mt-3"><strong>You are responsible for reviewing and testing generated code before production use.</strong></p>
          </section>

          {/* Limitation of Liability */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">8. Limitation of Liability</h2>

            <ul className="list-disc pl-6 space-y-2">
              <li>To the maximum extent permitted by law, we are not liable for indirect, incidental, or consequential damages.</li>
              <li>Our total liability will not exceed the amount you paid us in the 12 months before the claim, or $100, whichever is greater.</li>
            </ul>
          </section>

          {/* Termination */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">9. Termination</h2>

            <ul className="list-disc pl-6 space-y-2">
              <li>We may suspend or terminate access for violations, fraud, or abuse.</li>
              <li>You may delete your account at any time.</li>
            </ul>
          </section>

          {/* Changes */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">10. Changes</h2>

            <p>We may update these Terms. Continued use of the service means you accept the updated Terms.</p>
          </section>

          {/* Contact */}
          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground-primary">11. Contact</h2>

            <p>For questions about these Terms:</p>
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

export default Terms;

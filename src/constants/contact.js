// One place for TurfX's public contact details, used by the footer, Contact page and legal pages.
// Change them here and every page stays in step.
export const CONTACT = {
    email: 'support@turfx.com',
    privacyEmail: 'privacy@turfx.com',
    phone: '+91 98765 43210',
    phoneHref: 'tel:+919876543210',
    addressLines: ['123 Sports Complex, Andheri West', 'Mumbai, Maharashtra 400053'],
    // HQ pin for the Contact page map (Andheri West, Mumbai)
    coords: [19.1364, 72.8296],
    social: '@TurfXApp',
};

export const CONTACT_ADDRESS = CONTACT.addressLines.join(', ');

export const directionsUrl = () =>
    `https://www.google.com/maps/dir/?api=1&destination=${CONTACT.coords.join(',')}`;

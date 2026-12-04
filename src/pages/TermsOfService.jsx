import React from 'react';
import { FileText, UserCircle, CreditCard, RotateCcw, Trophy, MapPin, MessagesSquare, ShieldAlert, RefreshCw, Mail } from 'lucide-react';
import DocPage, { DocList } from '../components/docs/DocPage';
import { CONTACT } from '../constants/contact';

const UPDATED = '4 December 2026';

const sections = [
    {
        id: 'about', title: 'About these terms', short: 'About', icon: FileText,
        body: (
            <>
                <p>TurfX helps you find and book sports venues, enter tournaments, and organise games with other players. The venues listed on TurfX are run by independent owners we call <strong>venue partners</strong>.</p>
                <p>By creating an account or using TurfX, you agree to these terms. If you don't agree with them, please don't use the service.</p>
            </>
        ),
    },
    {
        id: 'account', title: 'Your account', short: 'Account', icon: UserCircle,
        body: (
            <DocList items={[
                'Give accurate details when you sign up, and keep them up to date.',
                'Keep your password private. You are responsible for what happens on your account.',
                <>If you think someone else has used your account, email us right away at <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.</>,
                'We may suspend or close accounts that break these terms or misuse the service.',
            ]} />
        ),
    },
    {
        id: 'bookings', title: 'Bookings and payments', short: 'Bookings', icon: CreditCard,
        body: (
            <>
                <p>Prices are set by each venue partner and can vary by court, at weekends and during peak hours (6 PM to 10 PM). The price you see is checked again on our server before you pay.</p>
                <DocList items={[
                    'When you start checking out, we hold your slot for 15 minutes so nobody else can take it while you pay.',
                    'Payments are processed by Razorpay. TurfX never sees or stores your full card details.',
                    'Your booking is confirmed once the payment is verified. Your entry pass, with its QR code, is in My Bookings. Show it at the venue gate.',
                    'If your payment completes after the hold has expired and someone else has taken the slot, we refund you in full.',
                ]} />
            </>
        ),
    },
    {
        id: 'cancellations', title: 'Cancellations and refunds', short: 'Refunds', icon: RotateCcw,
        body: (
            <>
                <p>You can cancel a booking you paid for online yourself, from <strong>My Bookings</strong>, any time before the slot starts. Before you confirm, we show you exactly how much you'll get back.</p>
                <DocList items={[
                    <><strong>24 hours or more</strong> before your slot starts: full refund.</>,
                    <><strong>Less than 24 hours</strong> before your slot starts: a 50% cancellation fee applies, and you get the other 50% back.</>,
                    <>Once the slot has started, or you've checked in at the venue, the booking can't be cancelled.</>,
                    <>If the <strong>venue cancels</strong> or can't host your booking: full refund.</>,
                ]} />
                <p>Bookings made at the venue itself (not through TurfX checkout) are cancelled with the venue directly.</p>
                <p>Refunds go back to the payment method you used, usually within 5–7 working days, depending on your bank. If a refund can't be started automatically, our team completes it by hand within 2 working days.</p>
            </>
        ),
    },
    {
        id: 'tournaments', title: 'Tournaments', short: 'Tournaments', icon: Trophy,
        body: (
            <DocList items={[
                'Each tournament shows its own format, squad size, entry fee, prizes and deadlines. Read them before you register.',
                "Your team's place is confirmed once the entry fee is paid and verified.",
                'If the tournament fills up while your payment is still going through, your entry fee is refunded.',
                "Organisers run the matches. Their decisions on rules and results are final.",
            ]} />
        ),
    },
    {
        id: 'venue', title: 'At the venue', short: 'At the venue', icon: MapPin,
        body: (
            <DocList items={[
                'Arrive on time. Your slot ends at the booked time, even if you start late.',
                "Follow the venue's rules, including footwear, equipment and behaviour.",
                'Venues may charge you for damage you cause, and may refuse entry for unsafe behaviour.',
            ]} />
        ),
    },
    {
        id: 'community', title: 'Community and your content', short: 'Community', icon: MessagesSquare,
        body: (
            <>
                <p>You're responsible for what you post on TurfX, including discussions, comments, scorecards and playbooks. Don't post anything that:</p>
                <DocList items={[
                    'harasses, threatens or abuses anyone, or attacks people for who they are',
                    'is spam, misleading, or illegal',
                    "shares someone else's private information without their permission",
                ]} />
                <p>You keep ownership of your content. By posting it, you let us show it on TurfX. We may remove content or suspend accounts that break these rules.</p>
            </>
        ),
    },
    {
        id: 'safety', title: 'Safety and liability', short: 'Safety', icon: ShieldAlert,
        body: (
            <>
                <p>Sport carries a risk of injury. Play within your fitness and skill, and use proper equipment. Venue partners are responsible for their own facilities.</p>
                <p>As far as the law allows, TurfX is not responsible for injuries, or for belongings lost or damaged at a venue. Nothing in these terms takes away rights you have by law.</p>
            </>
        ),
    },
    {
        id: 'changes', title: 'Changes to these terms', short: 'Changes', icon: RefreshCw,
        body: (
            <p>We may update these terms from time to time. When we do, we'll change the "last updated" date at the top of this page, and we'll let you know in the app about any important changes. If you keep using TurfX after an update, you accept the new terms.</p>
        ),
    },
    {
        id: 'contact', title: 'Contact us', short: 'Contact', icon: Mail,
        body: (
            <p>Questions about these terms? Email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or call <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>.</p>
        ),
    },
];

export default function TermsOfService() {
    return (
        <DocPage
            accent="green"
            titleTop="Terms"
            titleBottom="of Service"
            updated={UPDATED}
            summary={
                <ul className="space-y-2 list-disc pl-5 marker:text-neon-green">
                    <li>Book and pay through TurfX. Your slot is held for 15 minutes while you pay.</li>
                    <li>Cancel 24 hours or more before your slot for a full refund. Later than that, a 50% fee applies.</li>
                    <li>Respect the venue and other players. You play at your own risk.</li>
                </ul>
            }
            sections={sections}
        />
    );
}

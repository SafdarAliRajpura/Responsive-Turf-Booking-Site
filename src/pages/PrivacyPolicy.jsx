import React from 'react';
import { Eye, Settings2, Share2, HardDrive, Clock, ShieldCheck, SlidersHorizontal, Mail } from 'lucide-react';
import DocPage, { DocList } from '../components/docs/DocPage';
import { CONTACT } from '../constants/contact';

const UPDATED = '4 December 2026';

const sections = [
    {
        id: 'collect', title: 'What we collect', short: 'What we collect', icon: Eye,
        body: (
            <DocList accent="blue" items={[
                <><strong>Account details:</strong> your name, email address, phone number, the avatar you choose and your password. The password is stored only in encrypted (hashed) form.</>,
                <><strong>Activity:</strong> your bookings, tournament registrations and squads, and the posts, comments, scorecards and playbooks you create.</>,
                <><strong>Payments:</strong> Razorpay processes them. We keep the order and payment IDs, but never your card or bank details.</>,
                <><strong>Messages:</strong> anything you send us through the contact form.</>,
            ]} />
        ),
    },
    {
        id: 'use', title: 'How we use it', short: 'How we use it', icon: Settings2,
        body: (
            <DocList accent="blue" items={[
                'To run your bookings and tournament entries, and to check you in at the venue.',
                'To send you booking confirmations, cancellations and in-app notifications.',
                'To show leaderboards, community activity and match records.',
                'To answer your questions, keep accounts secure and prevent misuse.',
            ]} />
        ),
    },
    {
        id: 'share', title: 'Who we share it with', short: 'Sharing', icon: Share2,
        body: (
            <>
                <DocList accent="blue" items={[
                    <><strong>Venue partners</strong> see your name and booking details for bookings at their venue, so they can check you in.</>,
                    <><strong>Razorpay</strong> handles your payments.</>,
                    <><strong>Other players</strong> can see your name, avatar, community posts and leaderboard stats.</>,
                    <>Our <strong>email provider</strong> sends booking emails on our behalf.</>,
                ]} />
                <p><strong>We don't sell your personal data</strong>, and we don't share it with advertisers.</p>
            </>
        ),
    },
    {
        id: 'storage', title: 'Cookies and local storage', short: 'Storage', icon: HardDrive,
        body: (
            <>
                <p>We don't use advertising or tracking cookies. To keep you signed in, we save a login token and your basic profile in your browser's local storage. Logging out removes them.</p>
                <p>Some content loads from other services: map tiles from OpenStreetMap, and avatars from DiceBear. Like any website, those services can see your IP address when your browser loads them.</p>
            </>
        ),
    },
    {
        id: 'retention', title: 'How long we keep it', short: 'Retention', icon: Clock,
        body: (
            <p>We keep your data while your account is active. If you ask us to delete your account, we delete your personal data. The exception is booking and payment records that we must keep for accounting or legal reasons.</p>
        ),
    },
    {
        id: 'security', title: 'Keeping it safe', short: 'Security', icon: ShieldCheck,
        body: (
            <p>Passwords are hashed, never stored in plain text, and payments go through Razorpay rather than our own servers. No system is perfectly secure, so please use a strong password that you don't use anywhere else. If you notice anything suspicious, email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.</p>
        ),
    },
    {
        id: 'choices', title: 'Your choices', short: 'Your choices', icon: SlidersHorizontal,
        body: (
            <DocList accent="blue" items={[
                'Ask for a copy of the personal data we hold about you.',
                'Ask us to correct anything that is wrong.',
                'Ask us to delete your account and personal data.',
                <>To do any of these, email <a href={`mailto:${CONTACT.privacyEmail}`}>{CONTACT.privacyEmail}</a> from the email address on your account.</>,
            ]} />
        ),
    },
    {
        id: 'contact', title: 'Contact us', short: 'Contact', icon: Mail,
        body: (
            <p>Questions about your privacy? Email <a href={`mailto:${CONTACT.privacyEmail}`}>{CONTACT.privacyEmail}</a> or write to us at {CONTACT.addressLines.join(', ')}.</p>
        ),
    },
];

export default function PrivacyPolicy() {
    return (
        <DocPage
            accent="blue"
            titleTop="Privacy"
            titleBottom="Policy"
            updated={UPDATED}
            summary={
                <ul className="space-y-2 list-disc pl-5 marker:text-neon-blue">
                    <li>We collect only what we need to run bookings, tournaments and the community.</li>
                    <li>Razorpay handles payments. We never see your card details.</li>
                    <li>We don't sell your data. You can ask us to delete it at any time.</li>
                </ul>
            }
            sections={sections}
        />
    );
}

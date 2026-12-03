// Display-side mirror of the backend pricing rules (Mern-Backend/utils/bookingRules.js).
// The server always recomputes the price; this only keeps the UI's "Total Fee" honest.

export const PEAK_START_HOUR = 18; // 6 PM
export const PEAK_END_HOUR = 22;   // 10 PM (exclusive)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-12-20" -> Date at local midnight (avoids the UTC shift of new Date("2026-12-20"))
export const parseLocalDate = (iso) => {
    const [y, m, d] = String(iso || '').split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d) : null;
};

// "2026-12-20" -> "20 Dec 2026" (the format bookings are stored with)
export const formatBookingDate = (iso) => {
    const d = parseLocalDate(iso);
    return d ? `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '';
};

export const getLocalTodayDate = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// "08:00 PM" -> minutes since midnight
export const parseTimeToMinutes = (timeStr) => {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(timeStr || '').trim());
    if (!m) return 0;
    let h = Number(m[1]) % 12;
    if (m[3].toUpperCase() === 'PM') h += 12;
    return h * 60 + Number(m[2]);
};

/**
 * Hourly rate for a court: its own price, raised to the venue's weekend and/or
 * peak-hour price when those windows apply.
 */
export const quoteRate = ({ courtPrice, weekendPrice, peakHourPrice, date, time }) => {
    const base = Number(courtPrice) || 0;
    const d = parseLocalDate(date);
    const candidates = [base];
    let isWeekend = false;
    let isPeak = false;
    if (d) {
        isWeekend = d.getDay() === 0 || d.getDay() === 6;
        if (isWeekend && weekendPrice > 0) candidates.push(Number(weekendPrice));
    }
    if (time) {
        const hour = Math.floor(parseTimeToMinutes(time) / 60);
        isPeak = hour >= PEAK_START_HOUR && hour < PEAK_END_HOUR;
        if (isPeak && peakHourPrice > 0) candidates.push(Number(peakHourPrice));
    }
    const amount = Math.max(...candidates);
    return { amount, isWeekend: isWeekend && weekendPrice > 0 && amount > base, isPeak: isPeak && peakHourPrice > 0 && amount > base };
};

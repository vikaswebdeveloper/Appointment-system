/**
 * Demo data for local testing: places, schedules, off days, customers,
 * past & upcoming bookings, payments, cancellation tickets and messages.
 *
 * Run:   npm run db:seed:demo
 * Safe to re-run: it removes previous demo data first (demo places by slug,
 * demo customers by @demo.local email). The owner account is never touched.
 */
import { PrismaClient, type BookingStatus, type PaymentStatus, type TicketStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { addMinutes, subDays, subHours } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

const prisma = new PrismaClient();
const TZ = process.env.BUSINESS_TIMEZONE || "Asia/Kolkata";
// Demo customers share a published password, so this script must never run against a live database.
// ALLOW_DEMO_SEED=1 is set only by the isolated end-to-end test server (its own throwaway database).
if ((process.env.NODE_ENV === "production" || /^postgres/.test(process.env.DATABASE_URL ?? "")) && process.env.ALLOW_DEMO_SEED !== "1") {
  throw new Error("Refusing to seed demo data in production (demo accounts use a published password).");
}

const DEMO_PASSWORD = "Demo@1234";

// Deterministic random so every run produces the same-looking data.
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

type DaySpec = { open: string; close: string } | null; // null = weekly off
type PlaceSpec = {
  slug: string;
  name: string;
  category: string;
  description: string;
  address: string;
  prepNotes: string;
  price: number; // rupees
  slotMinutes: number;
  capacity: number;
  isActive?: boolean;
  week: DaySpec[]; // index 0 = Sunday
};

const allDays = (open: string, close: string): DaySpec[] => Array.from({ length: 7 }, () => ({ open, close }));

const PLACES: PlaceSpec[] = [
  {
    slug: "city-care-general-physician",
    prepNotes: "Please arrive 10 minutes early. Bring any previous prescriptions or reports, and a valid photo ID.",
    name: "City Care Clinic - General Physician",
    category: "Hospital / Clinic",
    description: "Consultation with an experienced general physician for fever, infections, routine check-ups and prescriptions.\nPlease arrive 10 minutes early and bring any previous reports.",
    address: "12 MG Road, Bengaluru",
    price: 500,
    slotMinutes: 30,
    capacity: 1,
    week: [null, ...Array.from({ length: 6 }, () => ({ open: "10:00", close: "18:00" }))],
  },
  {
    slug: "green-turf-arena",
    prepNotes: "Turf shoes only (no metal studs). Arrive 10 minutes early to collect bibs; changing rooms close 15 minutes after your slot.",
    name: "Green Turf Arena - 5-a-side",
    category: "Sports Ground",
    description: "Floodlit 5-a-side football turf with FIFA-grade artificial grass, changing rooms and drinking water. Footballs and bibs included.",
    address: "Plot 7, Sector 21, Gurugram",
    price: 1200,
    slotMinutes: 60,
    capacity: 1,
    week: allDays("06:00", "23:00"),
  },
  {
    slug: "glow-salon-spa",
    prepNotes: "Come with clean, dry hair for styling sessions. Let us know about any allergies in the booking notes.",
    name: "Glow Salon & Spa - Hair & Styling",
    category: "Salon & Spa",
    description: "Haircut, styling and hair spa by senior stylists. Two stylists are available, so each slot can take two bookings.",
    address: "3rd Floor, Phoenix Mall, Pune",
    price: 800,
    slotMinutes: 45,
    capacity: 2,
    week: [{ open: "10:00", close: "20:00" }, null, ...Array.from({ length: 5 }, () => ({ open: "10:00", close: "20:00" }))],
  },
  {
    slug: "echo-podcast-studio",
    prepNotes: "Arrive 15 minutes early for a sound check. Bring your scripts; headphones and mics are provided.",
    name: "Echo Podcast Studio",
    category: "Studio",
    description: "Soundproof podcast room with 4 broadcast mics, a mixer and multi-camera video recording. A sound engineer is included.",
    address: "Bandra West, Mumbai",
    price: 1500,
    slotMinutes: 120,
    capacity: 1,
    week: [null, ...Array.from({ length: 5 }, () => ({ open: "09:00", close: "21:00" })), null],
  },
  {
    slug: "focus-meeting-room",
    prepNotes: "Check in at the WeWork reception with your booking ID. HDMI and USB-C adapters are in the room.",
    name: "Focus Meeting Room (8 seats)",
    category: "Meeting Room",
    description: "Quiet meeting room for 8 with a 65\" display, whiteboard, high-speed Wi-Fi and complimentary coffee.",
    address: "WeWork Galaxy, Residency Road, Bengaluru",
    price: 400,
    slotMinutes: 60,
    capacity: 1,
    week: [null, ...Array.from({ length: 5 }, () => ({ open: "08:00", close: "20:00" })), { open: "09:00", close: "14:00" }],
  },
  {
    slug: "powerfit-morning-yoga",
    prepNotes: "Wear comfortable clothing and eat light at least an hour before class. Mats are provided; bring a water bottle.",
    name: "PowerFit Morning Yoga",
    category: "Fitness",
    description: "Group yoga session for all levels. Mats are provided. Up to 15 people per class.",
    address: "PowerFit Studio, Indiranagar, Bengaluru",
    price: 300,
    slotMinutes: 60,
    capacity: 15,
    week: [null, ...Array.from({ length: 6 }, () => ({ open: "06:00", close: "10:00" }))],
  },
  {
    slug: "smile-dental-checkup",
    prepNotes: "Brush before your visit and bring any earlier X-rays.",
    name: "Smile Dental - Check-up",
    category: "Hospital / Clinic",
    description: "Dental check-up and cleaning with an experienced dentist. Includes an oral examination, professional scaling and advice on home care.",
    // Seeded switched off to demonstrate the inactive state (shown by the Live/Inactive badge, never in the name).
    address: "Koramangala, Bengaluru",
    price: 700,
    slotMinutes: 30,
    capacity: 1,
    isActive: false,
    week: [null, ...Array.from({ length: 6 }, () => ({ open: "10:00", close: "17:00" }))],
  },
];

const CUSTOMERS = [
  { name: "Demo Customer", email: "customer@demo.local", phone: "+91 98765 00001" },
  { name: "Aarav Sharma", email: "aarav@demo.local", phone: "+91 98765 00002" },
  { name: "Priya Patel", email: "priya@demo.local", phone: "+91 98765 00003" },
  { name: "Rohan Mehta", email: "rohan@demo.local", phone: "+91 98765 00004" },
  { name: "Ananya Iyer", email: "ananya@demo.local", phone: null },
  { name: "Vikram Singh", email: "vikram@demo.local", phone: "+91 98765 00006" },
  { name: "Sneha Reddy", email: "sneha@demo.local", phone: "+91 98765 00007" },
  { name: "Kabir Khan", email: "kabir@demo.local", phone: "+91 98765 00008" },
];

const CANCEL_REASONS = [
  "Something urgent came up at work.",
  "Feeling unwell, need to reschedule.",
  "Booked the wrong date by mistake.",
  "Travel plans changed.",
  "Team members are not available that day.",
];

const dateStr = (d: Date) => formatInTimeZone(d, TZ, "yyyy-MM-dd");
const addDaysStr = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const weekdayOf = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

function slotsFor(p: PlaceSpec, date: string) {
  const day = p.week[weekdayOf(date)];
  if (!day) return [];
  const midnight = fromZonedTime(`${date}T00:00:00`, TZ);
  const out: Date[] = [];
  for (let t = toMin(day.open); t + p.slotMinutes <= toMin(day.close); t += p.slotMinutes) out.push(addMinutes(midnight, t));
  return out;
}

let codeN = 0;
const code = () => `BK-DEMO${String(++codeN).padStart(4, "0")}`;

async function main() {
  const now = new Date();
  const today = dateStr(now);

  // ── Clean previous demo data ──────────────────────────────────────────
  const slugs = PLACES.map((p) => p.slug);
  const oldPlaces = await prisma.place.findMany({ where: { slug: { in: slugs } }, select: { id: true } });
  const oldUsers = await prisma.user.findMany({ where: { email: { endsWith: "@demo.local" } }, select: { id: true } });
  const bookingWhere = { OR: [{ placeId: { in: oldPlaces.map((p) => p.id) } }, { customerId: { in: oldUsers.map((u) => u.id) } }] };
  await prisma.cancellationTicket.deleteMany({ where: { booking: bookingWhere } });
  await prisma.payment.deleteMany({ where: { OR: [{ bookings: { some: bookingWhere } }, { customerId: { in: oldUsers.map((u) => u.id) } }] } });
  await prisma.booking.deleteMany({ where: bookingWhere });
  await prisma.place.deleteMany({ where: { slug: { in: slugs } } });
  await prisma.user.deleteMany({ where: { email: { endsWith: "@demo.local" } } });
  await prisma.contactMessage.deleteMany({ where: { email: { endsWith: "@demo.local" } } });

  // ── Customers ─────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const customers = [];
  for (const [i, c] of CUSTOMERS.entries()) {
    customers.push(await prisma.user.create({ data: { ...c, passwordHash, role: "CUSTOMER", createdAt: subDays(now, 90 - i * 8) } }));
  }
  const mainCustomer = customers[0];

  // ── Places, weekly hours, off days ────────────────────────────────────
  const places = [];
  for (const [i, p] of PLACES.entries()) {
    const place = await prisma.place.create({
      data: {
        slug: p.slug,
        name: p.name,
        category: p.category,
        description: p.description,
        address: p.address,
        prepNotes: p.prepNotes,
        pricePaise: p.price * 100,
        slotMinutes: p.slotMinutes,
        capacity: p.capacity,
        advanceDays: 30,
        isActive: p.isActive ?? true,
        createdAt: subDays(now, 120 - i),
        schedules: {
          create: p.week.map((d, weekday) => ({ weekday, isOff: d === null, openTime: d?.open ?? "09:00", closeTime: d?.close ?? "18:00" })),
        },
        blockedDates: {
          create: [
            { date: addDaysStr(today, 5 + i), reason: pick(["Maintenance", "Staff training", "Public holiday", "Private event"]) },
            ...(i % 2 === 0 ? [{ date: addDaysStr(today, 12), reason: "Festival holiday" }] : []),
          ],
        },
      },
    });
    places.push({ spec: p, place });
  }

  // ── Bookings (past 60 days + next 10 days) ────────────────────────────
  let counts = { bookings: 0, tickets: 0 };
  const usedSeats = new Map<string, number>(); // `${placeId}|${startISO}` -> seats used

  for (const { spec, place } of places) {
    if (!place.isActive) continue;
    for (let offset = -60; offset <= 10; offset++) {
      const date = addDaysStr(today, offset);
      const slots = slotsFor(spec, date);
      if (!slots.length || place.capacity === 0) continue;
      // Busier recently and on weekends.
      const weekend = [0, 6].includes(weekdayOf(date));
      const n = Math.floor(rand() * (weekend ? 4 : 3)) + (offset > -20 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const startAt = pick(slots);
        const key = `${place.id}|${startAt.toISOString()}`;
        const seat = usedSeats.get(key) ?? 0;
        if (seat >= place.capacity) continue;
        if (offset >= 0 && startAt <= now) continue; // keep today's past slots out of "upcoming"
        usedSeats.set(key, seat + 1);

        const isPast = startAt < now;
        const customer = rand() < 0.25 ? mainCustomer : pick(customers);
        const paidAt = new Date(Math.min(subHours(startAt, 2 + Math.floor(rand() * 96)).getTime(), subHours(now, 1).getTime()));
        const amount = place.pricePaise;

        // Decide the lifecycle of this booking.
        let status: BookingStatus = "CONFIRMED";
        let ticket: { status: TicketStatus; percent: number } | null = null;
        const r = rand();
        if (isPast && r < 0.08) {
          status = "CANCELLED";
          ticket = { status: "APPROVED", percent: rand() < 0.7 ? 70 : 50 };
        } else if (isPast && r < 0.11) {
          ticket = { status: "REJECTED", percent: 70 };
        } else if (!isPast && r < 0.1) {
          status = "CANCEL_REQUESTED";
          ticket = { status: "OPEN", percent: startAt.getTime() - now.getTime() > 3600_000 ? 70 : 50 };
        }

        const refund = ticket?.status === "APPROVED" ? Math.round((amount * ticket.percent) / 100) : 0;
        const paymentStatus: PaymentStatus = refund > 0 ? "PARTIALLY_REFUNDED" : "PAID";
        const id = code();

        const payment = await prisma.payment.create({
          data: {
            customerId: customer.id,
            razorpayOrderId: `order_demo_${id}`,
            razorpayPaymentId: `pay_demo_${id}`,
            amountPaise: amount,
            refundedPaise: refund,
            razorpayRefundId: refund ? `rfnd_demo_${id}` : null,
            status: paymentStatus,
            paidAt,
            createdAt: paidAt,
          },
        });
        const booking = await prisma.booking.create({
          data: {
            paymentId: payment.id,
            code: id,
            placeId: place.id,
            customerId: customer.id,
            startAt,
            endAt: addMinutes(startAt, place.slotMinutes),
            seat: status === "CANCELLED" ? null : seat,
            amountPaise: amount,
            status,
            notes: rand() < 0.15 ? pick(["Please keep the AC on.", "First visit.", "Need parking.", "Bringing 2 guests."]) : null,
            createdAt: paidAt,
          },
        });
        counts.bookings++;

        if (ticket) {
          const raisedAt = new Date(Math.min(addMinutes(paidAt, 60 * (1 + Math.floor(rand() * 24))).getTime(), subMinutesSafe(startAt, 30).getTime(), now.getTime()));
          await prisma.cancellationTicket.create({
            data: {
              bookingId: booking.id,
              customerId: customer.id,
              reason: pick(CANCEL_REASONS),
              refundPercent: ticket.percent,
              refundPaise: Math.round((amount * ticket.percent) / 100),
              status: ticket.status,
              ownerNote: ticket.status === "REJECTED" ? "Sorry, the slot can't be released this close to the date." : ticket.status === "APPROVED" ? "Approved - hope to see you soon!" : null,
              resolvedAt: ticket.status === "OPEN" ? null : addMinutes(raisedAt, 90),
              createdAt: raisedAt,
            },
          });
          counts.tickets++;
        }
      }
    }
  }

  // Guarantee the demo customer has an upcoming booking with an open ticket to look at.
  const hasOpen = await prisma.cancellationTicket.count({ where: { customerId: mainCustomer.id, status: "OPEN" } });
  if (!hasOpen) {
    const turf = places.find((p) => p.spec.slug === "green-turf-arena")!;
    for (let offset = 3; offset < 10; offset++) {
      const slot = slotsFor(turf.spec, addDaysStr(today, offset)).find((s) => !usedSeats.has(`${turf.place.id}|${s.toISOString()}`));
      if (!slot) continue;
      const id = code();
      const pay = await prisma.payment.create({
        data: { customerId: mainCustomer.id, razorpayOrderId: `order_demo_${id}`, razorpayPaymentId: `pay_demo_${id}`, amountPaise: turf.place.pricePaise, status: "PAID", paidAt: subDays(now, 1) },
      });
      const b = await prisma.booking.create({
        data: {
          paymentId: pay.id,
          code: id, placeId: turf.place.id, customerId: mainCustomer.id, startAt: slot, endAt: addMinutes(slot, 60), seat: 0,
          amountPaise: turf.place.pricePaise, status: "CANCEL_REQUESTED", createdAt: subDays(now, 1),
        },
      });
      await prisma.cancellationTicket.create({
        data: { bookingId: b.id, customerId: mainCustomer.id, reason: "Travel plans changed.", refundPercent: 70, refundPaise: Math.round(turf.place.pricePaise * 0.7) },
      });
      counts = { bookings: counts.bookings + 1, tickets: counts.tickets + 1 };
      break;
    }
  }

  // ── Contact messages ──────────────────────────────────────────────────
  await prisma.contactMessage.createMany({
    data: [
      { name: "Aarav Sharma", email: "aarav@demo.local", subject: "Parking at Green Turf?", message: "Hi, is there parking available near the turf for 5-6 bikes? Thanks!", createdAt: subHours(now, 5) },
      { name: "Priya Patel", email: "priya@demo.local", subject: "Group booking for yoga", message: "We are a group of 10 colleagues. Can we book a whole yoga class together every Saturday?", createdAt: subDays(now, 1), isRead: true },
      { name: "Kabir Khan", email: "kabir@demo.local", subject: "Invoice for podcast studio", message: "Could you share a GST invoice for my last booking at Echo Podcast Studio?", createdAt: subDays(now, 3) },
    ],
  });

  console.log(`✔ Demo data ready: ${places.length} places, ${customers.length} customers, ${counts.bookings} bookings, ${counts.tickets} cancellation tickets, 3 messages`);
  console.log(`  Customer login: customer@demo.local / ${DEMO_PASSWORD}  (all *@demo.local customers use the same password)`);
}

function subMinutesSafe(d: Date, m: number) {
  return addMinutes(d, -m);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

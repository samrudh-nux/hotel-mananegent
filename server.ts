import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';

type UserRole = 'CUSTOMER' | 'STAFF' | 'ADMIN';
type RoomType = 'Single' | 'Double' | 'Suite';
type BookingStatus = 'CONFIRMED' | 'CHECKED_OUT' | 'CANCELLED';
type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'UPI' | 'BANK_TRANSFER';
type PaymentStatus = 'PAID' | 'PENDING' | 'REFUNDED';
type HotelDataSource = 'DEMO_CATALOG' | 'EXTERNAL_FEED';

interface StoredUser {
  userId: string;
  fullName: string;
  email: string;
  passwordHash: string;
  phone: string;
  address: string;
  profilePhoto: string;
  role: UserRole;
  preferences: {
    notifyEmail: boolean;
    notifyPromo: boolean;
    profilePublic: boolean;
  };
  active: boolean;
  createdAt: string;
}

interface StoredHotel {
  hotelId: string;
  name: string;
  description: string;
  location: {
    address: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
    nearbyLandmarks: { name: string; distance: string; category: string }[];
  };
  rating: number;
  popularityScore: number;
  facilities: string[];
  images: string[];
  dataSource: HotelDataSource;
}

interface StoredRoom {
  roomId: string;
  hotelId: string;
  roomNumber: string;
  roomType: RoomType;
  pricePerNight: number;
  capacity: number;
  available: boolean;
  facilities: string[];
  imageUrl: string;
}

interface StoredBooking {
  bookingId: string;
  userId: string;
  hotelId: string;
  hotelName: string;
  roomId: string;
  roomNumber: string;
  roomType: RoomType;
  guestName: string;
  guestEmail: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  subtotal: number;
  tax: number;
  totalPrice: number;
  status: BookingStatus;
  payment: {
    paymentId: string;
    bookingId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    paidAt: string;
  };
  createdAt: string;
}

interface StoredReview {
  reviewId: string;
  hotelId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface DatabaseSchema {
  seedVersion?: number;
  users: StoredUser[];
  hotels: StoredHotel[];
  rooms: StoredRoom[];
  bookings: StoredBooking[];
  reviews: StoredReview[];
}

const CURRENT_SEED_VERSION = 2;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'aurelia_hms_db.json');
const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TAX_RATE = 0.12;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function signToken(payload: { userId: string; role: UserRole; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { userId: string; role: UserRole; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeImageUrl(url: string | undefined): string {
  if (!url || !url.trim()) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  throw new Error('Image URL must start with https:// or /src/assets/.');
}

function createInitialSeed(): DatabaseSchema {
  const sampleGuestId = 'USR-1001';
  const sampleStaffId = 'USR-1002';

  const hotels: StoredHotel[] = [
    {
      hotelId: 'HTL-1',
      name: 'Taj Pichola Heritage Palace',
      description:
        'Iconic white-marble lakefront palace in Udaipur featuring carved jharokha arches, royal courtyard dining, Ayurvedic spa suites, and private boat transfers.',
      location: {
        address: 'Pichola Lake Island, Udaipur, Rajasthan 313001',
        city: 'Udaipur',
        country: 'India',
        latitude: 24.5754,
        longitude: 73.68,
        nearbyLandmarks: [
          { name: 'City Palace Udaipur', distance: '0.4 km', category: 'Heritage' },
          { name: 'Jagdish Temple', distance: '0.7 km', category: 'Temple' },
          { name: 'Bansi Ghat Jetty', distance: '0.2 km', category: 'Lakefront' },
        ],
      },
      rating: 4.96,
      popularityScore: 99,
      facilities: [
        'Ayurvedic Jiva Spa',
        'Lakefront Dining',
        'Private Boat Arrival',
        '24-Hour Royal Butler',
        'Heritage Courtyard',
      ],
      images: [
        '/src/assets/images/hotel_solaris_bay_1796229295344.jpg',
        '/src/assets/images/room_presidential_suite_1796229295958.jpg',
        '/src/assets/images/room_deluxe_king_1796229296038.jpg',
      ],
      dataSource: 'DEMO_CATALOG',
    },
    {
      hotelId: 'HTL-2',
      name: 'Aurelia Grand Colaba',
      description:
        'Neoclassical sea-facing landmark overlooking Apollo Bunder in South Mumbai with sunlit harbour suites, coastal conservatory dining, and dedicated concierge.',
      location: {
        address: 'Apollo Bunder, Colaba, Mumbai, Maharashtra 400001',
        city: 'Mumbai',
        country: 'India',
        latitude: 18.9217,
        longitude: 72.8332,
        nearbyLandmarks: [
          { name: 'Gateway of India', distance: '0.1 km', category: 'Landmark' },
          { name: 'Kala Ghoda Art Precinct', distance: '0.9 km', category: 'Culture' },
          { name: 'Marine Drive Promenade', distance: '1.8 km', category: 'Waterfront' },
        ],
      },
      rating: 4.92,
      popularityScore: 96,
      facilities: [
        'Arabian Sea Terrace',
        'Thermal Limestone Spa',
        '24-Hour Concierge',
        'Chauffeur Arrival',
        'Executive Lounge',
      ],
      images: [
        '/src/assets/images/hero_aurelia_grand_1796229295278.jpg',
        '/src/assets/images/room_deluxe_king_1796229296038.jpg',
        '/src/assets/images/room_presidential_suite_1796229295958.jpg',
      ],
      dataSource: 'DEMO_CATALOG',
    },
    {
      hotelId: 'HTL-3',
      name: 'Himalayan Cedar Retreat',
      description:
        'Deodar-and-stone mountain sanctuary perched along the Mashobra ridge in Shimla with wood-fired hearth lounges, heated indoor pool, and cedar sauna rituals.',
      location: {
        address: 'Chharabra Ridge, Mashobra, Shimla, Himachal Pradesh 171012',
        city: 'Shimla',
        country: 'India',
        latitude: 31.1112,
        longitude: 77.2248,
        nearbyLandmarks: [
          { name: 'Kufri Ridge Viewpoint', distance: '4.1 km', category: 'Scenic' },
          { name: 'Jakhoo Temple', distance: '6.2 km', category: 'Landmark' },
          { name: 'The Ridge Promenade', distance: '9.5 km', category: 'Town Center' },
        ],
      },
      rating: 4.89,
      popularityScore: 93,
      facilities: [
        'Cedar Thermal Sauna',
        'Heated Infinity Pool',
        'Hearth Great Room',
        'Guided Forest Trails',
        'Mountain Butler',
      ],
      images: [
        '/src/assets/images/hotel_alpine_crest_1796229295275.jpg',
        '/src/assets/images/room_presidential_suite_1796229295958.jpg',
      ],
      dataSource: 'DEMO_CATALOG',
    },
    {
      hotelId: 'HTL-4',
      name: 'Amber Courtyard Haveli',
      description:
        'Sandstone courtyard haveli nestled near Amer Fort in Jaipur featuring hand-painted fresco salons, rooftop candlelit thalis, and tranquil stepwell gardens.',
      location: {
        address: 'Amer Road, Pink City, Jaipur, Rajasthan 302002',
        city: 'Jaipur',
        country: 'India',
        latitude: 26.9855,
        longitude: 75.8513,
        nearbyLandmarks: [
          { name: 'Amber Palace', distance: '0.6 km', category: 'Heritage' },
          { name: 'Jal Mahal Lake', distance: '3.2 km', category: 'Landmark' },
          { name: 'Hawa Mahal', distance: '8.4 km', category: 'Historic' },
        ],
      },
      rating: 4.86,
      popularityScore: 90,
      facilities: [
        'Stepwell Garden Pool',
        'Rajasthani Courtyard Dining',
        'Cultural Folk Evenings',
        'Heritage Concierge',
      ],
      images: [
        '/src/assets/images/room_deluxe_king_1796229296038.jpg',
        '/src/assets/images/hero_aurelia_grand_1796229295278.jpg',
      ],
      dataSource: 'DEMO_CATALOG',
    },
  ];

  const rooms: StoredRoom[] = [
    {
      roomId: 'RM-101',
      hotelId: 'HTL-1',
      roomNumber: '101',
      roomType: 'Single',
      pricePerNight: 8500,
      capacity: 1,
      available: true,
      facilities: ['Queen heritage linen bed', 'Jharokha window seat', 'Rain shower', 'Chai & espresso bar'],
      imageUrl: '/src/assets/images/room_deluxe_king_1796229296038.jpg',
    },
    {
      roomId: 'RM-102',
      hotelId: 'HTL-1',
      roomNumber: '204',
      roomType: 'Double',
      pricePerNight: 14500,
      capacity: 2,
      available: true,
      facilities: ['King canopy bed', 'Lake Pichola balcony', 'Marble soaking tub'],
      imageUrl: '/src/assets/images/hotel_solaris_bay_1796229295344.jpg',
    },
    {
      roomId: 'RM-103',
      hotelId: 'HTL-1',
      roomNumber: '401',
      roomType: 'Suite',
      pricePerNight: 32000,
      capacity: 4,
      available: true,
      facilities: ['Royal lakefront parlor', 'Private butler service', 'Sunset terrace dining'],
      imageUrl: '/src/assets/images/room_presidential_suite_1796229295958.jpg',
    },
    {
      roomId: 'RM-201',
      hotelId: 'HTL-2',
      roomNumber: '108',
      roomType: 'Single',
      pricePerNight: 7800,
      capacity: 1,
      available: true,
      facilities: ['Teak study desk', 'Courtyard view', 'Artisanal stone bath'],
      imageUrl: '/src/assets/images/room_deluxe_king_1796229296038.jpg',
    },
    {
      roomId: 'RM-202',
      hotelId: 'HTL-2',
      roomNumber: '212',
      roomType: 'Double',
      pricePerNight: 13200,
      capacity: 2,
      available: true,
      facilities: ['Arabian Sea view', 'Complimentary South Indian breakfast', 'Soaking tub'],
      imageUrl: '/src/assets/images/hero_aurelia_grand_1796229295278.jpg',
    },
    {
      roomId: 'RM-203',
      hotelId: 'HTL-2',
      roomNumber: '305',
      roomType: 'Suite',
      pricePerNight: 28500,
      capacity: 4,
      available: true,
      facilities: ['Panoramic harbour salon', 'Club lounge access', 'Chauffeur airport transfer'],
      imageUrl: '/src/assets/images/room_presidential_suite_1796229295958.jpg',
    },
    {
      roomId: 'RM-301',
      hotelId: 'HTL-3',
      roomNumber: '102',
      roomType: 'Single',
      pricePerNight: 6800,
      capacity: 1,
      available: true,
      facilities: ['Heated deodar floors', 'Pine valley window bench', 'Morning kahwa service'],
      imageUrl: '/src/assets/images/room_deluxe_king_1796229296038.jpg',
    },
    {
      roomId: 'RM-302',
      hotelId: 'HTL-3',
      roomNumber: '206',
      roomType: 'Double',
      pricePerNight: 11900,
      capacity: 3,
      available: true,
      facilities: ['Cedar fireplace', 'Himalayan ridge balcony', 'Thermal spa access'],
      imageUrl: '/src/assets/images/hotel_alpine_crest_1796229295275.jpg',
    },
    {
      roomId: 'RM-303',
      hotelId: 'HTL-3',
      roomNumber: '501',
      roomType: 'Suite',
      pricePerNight: 24500,
      capacity: 4,
      available: true,
      facilities: ['Two-story glass mountain loft', 'Private cedar sauna', 'Fireside dining'],
      imageUrl: '/src/assets/images/room_presidential_suite_1796229295958.jpg',
    },
    {
      roomId: 'RM-401',
      hotelId: 'HTL-4',
      roomNumber: '105',
      roomType: 'Single',
      pricePerNight: 6200,
      capacity: 1,
      available: true,
      facilities: ['Handloom textiles', 'Courtyard veranda', 'Rain shower'],
      imageUrl: '/src/assets/images/room_deluxe_king_1796229296038.jpg',
    },
    {
      roomId: 'RM-402',
      hotelId: 'HTL-4',
      roomNumber: '208',
      roomType: 'Double',
      pricePerNight: 10800,
      capacity: 2,
      available: true,
      facilities: ['Sandstone archway terrace', 'Breakfast in the stepwell garden', 'Soaking tub'],
      imageUrl: '/src/assets/images/room_deluxe_king_1796229296038.jpg',
    },
    {
      roomId: 'RM-403',
      hotelId: 'HTL-4',
      roomNumber: '301',
      roomType: 'Suite',
      pricePerNight: 22000,
      capacity: 4,
      available: true,
      facilities: ['Frescoed royal parlor', 'Private courtyard plunge pool', 'Evening heritage tour'],
      imageUrl: '/src/assets/images/room_presidential_suite_1796229295958.jpg',
    },
  ];

  const users: StoredUser[] = [
    {
      userId: sampleGuestId,
      fullName: 'Aarav Mehta',
      email: 'aarav.mehta@example.in',
      passwordHash: hashPassword('GuestPass2026!'),
      phone: '+91-98201-44510',
      address: '14 Pali Hill, Bandra West, Mumbai, India',
      profilePhoto: '',
      role: 'CUSTOMER',
      preferences: { notifyEmail: true, notifyPromo: false, profilePublic: false },
      active: true,
      createdAt: '2026-11-15T10:00:00.000Z',
    },
    {
      userId: sampleStaffId,
      fullName: 'Kavya Nair',
      email: 'staff@aureliagrand.in',
      passwordHash: hashPassword('StaffDesk2026!'),
      phone: '+91-22-5550-0140',
      address: 'Apollo Bunder, Colaba, Mumbai, India',
      profilePhoto: '',
      role: 'STAFF',
      preferences: { notifyEmail: true, notifyPromo: false, profilePublic: false },
      active: true,
      createdAt: '2026-11-15T10:00:00.000Z',
    },
  ];

  const bookings: StoredBooking[] = [
    {
      bookingId: 'BK-204101',
      userId: sampleGuestId,
      hotelId: 'HTL-1',
      hotelName: 'Taj Pichola Heritage Palace',
      roomId: 'RM-102',
      roomNumber: '204',
      roomType: 'Double',
      guestName: 'Aarav Mehta',
      guestEmail: 'aarav.mehta@example.in',
      checkInDate: '2026-12-10',
      checkOutDate: '2026-12-13',
      nights: 3,
      subtotal: 43500,
      tax: 5220,
      totalPrice: 48720,
      status: 'CONFIRMED',
      payment: {
        paymentId: 'PAY-90124',
        bookingId: 'BK-204101',
        amount: 48720,
        paymentMethod: 'UPI',
        paymentStatus: 'PAID',
        paidAt: '2026-12-01T14:20:00.000Z',
      },
      createdAt: '2026-12-01T14:20:00.000Z',
    },
    {
      bookingId: 'BK-204088',
      userId: sampleGuestId,
      hotelId: 'HTL-2',
      hotelName: 'Aurelia Grand Colaba',
      roomId: 'RM-202',
      roomNumber: '212',
      roomType: 'Double',
      guestName: 'Aarav Mehta',
      guestEmail: 'aarav.mehta@example.in',
      checkInDate: '2026-11-10',
      checkOutDate: '2026-11-12',
      nights: 2,
      subtotal: 26400,
      tax: 3168,
      totalPrice: 29568,
      status: 'CHECKED_OUT',
      payment: {
        paymentId: 'PAY-90077',
        bookingId: 'BK-204088',
        amount: 29568,
        paymentMethod: 'CREDIT_CARD',
        paymentStatus: 'PAID',
        paidAt: '2026-11-08T09:15:00.000Z',
      },
      createdAt: '2026-11-08T09:15:00.000Z',
    },
  ];

  const reviews: StoredReview[] = [
    {
      reviewId: 'REV-1',
      hotelId: 'HTL-1',
      userId: sampleGuestId,
      authorName: 'Aarav Mehta',
      rating: 5,
      comment:
        'Arriving by private boat onto Lake Pichola at sunset felt unforgettable. Warm hospitality and spotless marble suites.',
      createdAt: '2026-11-22T12:00:00.000Z',
    },
    {
      reviewId: 'REV-2',
      hotelId: 'HTL-2',
      userId: sampleGuestId,
      authorName: 'Ananya Deshmukh',
      rating: 5,
      comment:
        'Unmatched views of the Gateway of India from the harbour suite and effortless check-out before our morning flight.',
      createdAt: '2026-11-18T17:30:00.000Z',
    },
    {
      reviewId: 'REV-3',
      hotelId: 'HTL-3',
      userId: sampleGuestId,
      authorName: 'Rohan Kapoor',
      rating: 5,
      comment:
        'Deodar cedar sauna overlooking misty Shimla peaks after a guided ridge walk was restorative and tranquil.',
      createdAt: '2026-11-25T19:00:00.000Z',
    },
  ];

  return { seedVersion: CURRENT_SEED_VERSION, users, hotels, rooms, bookings, reviews };
}

function loadDb(): DatabaseSchema {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const seeded = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  const parsed = JSON.parse(raw) as DatabaseSchema;
  if (parsed.seedVersion !== CURRENT_SEED_VERSION) {
    const seeded = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
  return parsed;
}

function saveDb(db: DatabaseSchema): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function sanitizeUser(u: StoredUser) {
  const { passwordHash: _ignored, ...safe } = u;
  return safe;
}

function isRoomAvailableForDates(
  db: DatabaseSchema,
  room: StoredRoom,
  checkIn?: string,
  checkOut?: string
): boolean {
  if (!room.available) return false;
  if (!checkIn || !checkOut) return true;
  return !db.bookings.some(
    (b) =>
      b.roomId === room.roomId &&
      b.status === 'CONFIRMED' &&
      b.checkInDate < checkOut &&
      b.checkOutDate > checkIn
  );
}

function calcStayPrice(room: StoredRoom, nights: number): number {
  let subtotal = room.pricePerNight * nights;
  if (room.roomType === 'Single' && nights >= 5) {
    subtotal *= 0.95;
  } else if (room.roomType === 'Suite' && nights >= 4) {
    subtotal *= 0.9;
  }
  return Math.round(subtotal * 100) / 100;
}

function daysBetween(checkIn: string, checkOut: string): number {
  const s = new Date(`${checkIn}T00:00:00Z`).getTime();
  const e = new Date(`${checkOut}T00:00:00Z`).getTime();
  return Math.round((e - s) / 86400000);
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid token.' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.userId === payload.userId && u.active);
  if (!user) {
    res.status(401).json({ error: 'Account unavailable or deactivated.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdminOrStaff(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || (req.authUser.role !== 'ADMIN' && req.authUser.role !== 'STAFF')) {
    res.status(403).json({ error: 'Administrator or Staff privileges required.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Ensure DB exists at boot
  loadDb();

  // Auth status & First-Run Admin Claim status
  app.get('/api/auth/status', (_req, res) => {
    const db = loadDb();
    const hasAdmin = db.users.some((u) => u.role === 'ADMIN' && u.active);
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      adminConfigured: hasAdmin || hasEnvPasscode,
      hasEnvPasscode,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const db = loadDb();
    const hasAdmin = db.users.some((u) => u.role === 'ADMIN' && u.active);
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    if (hasAdmin || hasEnvPasscode) {
      res.status(409).json({ error: 'Administrator account is already configured.' });
      return;
    }

    const { fullName, email, password, phone } = req.body ?? {};
    if (!fullName || String(fullName).trim().length < 2) {
      res.status(400).json({ error: 'Administrator full name is required.' });
      return;
    }
    if (!email || !/^[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(String(email).trim())) {
      res.status(400).json({ error: 'Valid administrator email is required.' });
      return;
    }
    if (!password || String(password).length < 8) {
      res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
      return;
    }
    const normEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const adminUser: StoredUser = {
      userId: `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      fullName: String(fullName).trim(),
      email: normEmail,
      passwordHash: hashPassword(String(password)),
      phone: phone ? String(phone).trim() : '+1-212-555-0100',
      address: 'Aurelia Grand Corporate HQ',
      profilePhoto: '',
      role: 'ADMIN',
      preferences: { notifyEmail: true, notifyPromo: false, profilePublic: false },
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(adminUser);
    saveDb(db);

    const token = signToken({
      userId: adminUser.userId,
      role: adminUser.role,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    res.status(201).json({ token, user: sanitizeUser(adminUser) });
  });

  app.post('/api/auth/register', (req, res) => {
    const { fullName, email, password, phone, address } = req.body ?? {};
    if (!fullName || String(fullName).trim().length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!email || !/^[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(String(email).trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!password || String(password).length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (!phone || String(phone).replace(/[^0-9]/g, '').length < 7) {
      res.status(400).json({ error: 'Phone number must contain at least 7 digits.' });
      return;
    }

    const db = loadDb();
    const normEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normEmail)) {
      res.status(409).json({ error: 'Email is already registered.' });
      return;
    }

    const user: StoredUser = {
      userId: `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      fullName: String(fullName).trim(),
      email: normEmail,
      passwordHash: hashPassword(String(password)),
      phone: String(phone).trim(),
      address: address ? String(address).trim() : '',
      profilePhoto: '',
      role: 'CUSTOMER',
      preferences: { notifyEmail: true, notifyPromo: false, profilePublic: false },
      active: true,
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    saveDb(db);

    const token = signToken({
      userId: user.userId,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const db = loadDb();
    const normEmail = String(email).trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normEmail);

    // Optional env ADMIN_PASSCODE login override for admin email or "admin@aureliagrand.com"
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (
      envPasscode &&
      normEmail === 'admin@aureliagrand.example' &&
      String(password) === envPasscode
    ) {
      let admin = db.users.find((u) => u.email === normEmail);
      if (!admin) {
        admin = {
          userId: 'USR-ENV-ADMIN',
          fullName: 'System Administrator',
          email: normEmail,
          passwordHash: hashPassword(envPasscode),
          phone: '+1-212-555-0100',
          address: 'Aurelia Grand HQ',
          profilePhoto: '',
          role: 'ADMIN',
          preferences: { notifyEmail: true, notifyPromo: false, profilePublic: false },
          active: true,
          createdAt: new Date().toISOString(),
        };
        db.users.push(admin);
        saveDb(db);
      }
      const token = signToken({
        userId: admin.userId,
        role: admin.role,
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.json({ token, user: sanitizeUser(admin) });
      return;
    }

    if (!user || !user.active || !verifyPassword(String(password), user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password, or account deactivated.' });
      return;
    }

    const token = signToken({
      userId: user.userId,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  // Public Hotel Search & Catalog (separating DEMO_CATALOG vs EXTERNAL_FEED)
  app.get('/api/hotels', (req, res) => {
    const db = loadDb();
    const query = String(req.query.query ?? '').trim().toLowerCase();
    const roomType = String(req.query.roomType ?? '').trim();
    const maxPriceRaw = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const checkIn = String(req.query.checkIn ?? '').trim();
    const checkOut = String(req.query.checkOut ?? '').trim();
    const sourceFilter = String(req.query.source ?? 'ALL').trim();

    const result = db.hotels
      .filter((h) => {
        if (h.location.country.toLowerCase() !== 'india') return false;
        if (sourceFilter === 'DEMO_CATALOG' && h.dataSource !== 'DEMO_CATALOG') return false;
        if (sourceFilter === 'EXTERNAL_FEED' && h.dataSource !== 'EXTERNAL_FEED') return false;
        if (query) {
          const hay = `${h.name} ${h.location.city} ${h.location.country} ${h.location.address}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.popularityScore ?? 0) - (a.popularityScore ?? 0) || b.rating - a.rating)
      .map((hotel) => {
        const hotelRooms = db.rooms
          .filter((r) => r.hotelId === hotel.hotelId)
          .map((r) => ({
            ...r,
            isAvailableForDates: isRoomAvailableForDates(db, r, checkIn || undefined, checkOut || undefined),
          }))
          .filter((r) => {
            if (roomType && roomType !== 'ALL' && r.roomType !== roomType) return false;
            if (maxPriceRaw && !Number.isNaN(maxPriceRaw) && r.pricePerNight > maxPriceRaw) return false;
            return true;
          });

        const hotelReviews = db.reviews
          .filter((rev) => rev.hotelId === hotel.hotelId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        const startingPrice =
          hotelRooms.length > 0 ? Math.min(...hotelRooms.map((r) => r.pricePerNight)) : 0;

        return {
          ...hotel,
          rooms: hotelRooms,
          reviews: hotelReviews,
          startingPrice,
        };
      })
      .filter((h) => (roomType && roomType !== 'ALL') || maxPriceRaw ? h.rooms.length > 0 : true);

    res.json({
      hotels: result,
      catalogMeta: {
        demoCount: db.hotels.filter((h) => h.dataSource === 'DEMO_CATALOG').length,
        externalCount: db.hotels.filter((h) => h.dataSource === 'EXTERNAL_FEED').length,
      },
    });
  });

  app.get('/api/hotels/:id', (req, res) => {
    const db = loadDb();
    const hotel = db.hotels.find((h) => h.hotelId === req.params.id);
    if (!hotel) {
      res.status(404).json({ error: 'Hotel not found.' });
      return;
    }
    const checkIn = String(req.query.checkIn ?? '').trim();
    const checkOut = String(req.query.checkOut ?? '').trim();
    const rooms = db.rooms
      .filter((r) => r.hotelId === hotel.hotelId)
      .map((r) => ({
        ...r,
        isAvailableForDates: isRoomAvailableForDates(db, r, checkIn || undefined, checkOut || undefined),
      }));
    const reviews = db.reviews.filter((rev) => rev.hotelId === hotel.hotelId);
    res.json({
      ...hotel,
      rooms,
      reviews,
      startingPrice: rooms.length > 0 ? Math.min(...rooms.map((r) => r.pricePerNight)) : 0,
    });
  });

  // Authenticated Customer Bookings
  app.get('/api/bookings/me', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const mine = db.bookings
      .filter((b) => b.userId === req.authUser!.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ bookings: mine });
  });

  app.post('/api/bookings', requireAuth, (req: AuthedRequest, res) => {
    const { roomId, guestName, guestEmail, checkInDate, checkOutDate, paymentMethod } = req.body ?? {};
    if (!roomId || !guestName || !guestEmail || !checkInDate || !checkOutDate) {
      res.status(400).json({ error: 'Room, guest details, and stay dates are required.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkInDate) || !/^\d{4}-\d{2}-\d{2}$/.test(checkOutDate)) {
      res.status(400).json({ error: 'Dates must use YYYY-MM-DD format.' });
      return;
    }
    if (checkOutDate <= checkInDate) {
      res.status(400).json({ error: 'Check-out date must be strictly after check-in date.' });
      return;
    }

    const db = loadDb();
    const room = db.rooms.find((r) => r.roomId === roomId);
    if (!room) {
      res.status(404).json({ error: 'Selected room not found.' });
      return;
    }
    const hotel = db.hotels.find((h) => h.hotelId === room.hotelId);
    if (!hotel) {
      res.status(404).json({ error: 'Associated hotel not found.' });
      return;
    }

    if (!isRoomAvailableForDates(db, room, checkInDate, checkOutDate)) {
      res.status(409).json({
        error: `Room #${room.roomNumber} is unavailable or already booked between ${checkInDate} and ${checkOutDate}.`,
      });
      return;
    }

    const nights = Math.max(1, daysBetween(checkInDate, checkOutDate));
    const subtotal = calcStayPrice(room, nights);
    const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
    const totalPrice = Math.round((subtotal + tax) * 100) / 100;
    const bookingId = `BK-${crypto.randomInt(100000, 999999)}`;
    const now = new Date().toISOString();
    const validMethod: PaymentMethod = ['CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'BANK_TRANSFER'].includes(
      paymentMethod
    )
      ? paymentMethod
      : 'CREDIT_CARD';

    const booking: StoredBooking = {
      bookingId,
      userId: req.authUser!.userId,
      hotelId: hotel.hotelId,
      hotelName: hotel.name,
      roomId: room.roomId,
      roomNumber: room.roomNumber,
      roomType: room.roomType,
      guestName: String(guestName).trim(),
      guestEmail: String(guestEmail).trim(),
      checkInDate,
      checkOutDate,
      nights,
      subtotal,
      tax,
      totalPrice,
      status: 'CONFIRMED',
      payment: {
        paymentId: `PAY-${crypto.randomInt(10000, 99999)}`,
        bookingId,
        amount: totalPrice,
        paymentMethod: validMethod,
        paymentStatus: 'PAID',
        paidAt: now,
      },
      createdAt: now,
    };

    db.bookings.push(booking);
    saveDb(db);
    res.status(201).json({ booking });
  });

  app.post('/api/bookings/:id/cancel', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.bookingId === req.params.id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const privileged = req.authUser!.role === 'ADMIN' || req.authUser!.role === 'STAFF';
    if (!privileged && booking.userId !== req.authUser!.userId) {
      res.status(403).json({ error: 'You cannot cancel another user’s booking.' });
      return;
    }
    if (booking.status === 'CHECKED_OUT') {
      res.status(400).json({ error: 'Cannot cancel a booking after check-out.' });
      return;
    }
    booking.status = 'CANCELLED';
    booking.payment.paymentStatus = 'REFUNDED';
    saveDb(db);
    res.json({ booking });
  });

  app.post('/api/hotels/:id/reviews', requireAuth, (req: AuthedRequest, res) => {
    const { rating, comment } = req.body ?? {};
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    if (!comment || String(comment).trim().length < 5) {
      res.status(400).json({ error: 'Please write at least 5 characters for your review.' });
      return;
    }
    const db = loadDb();
    const hotel = db.hotels.find((h) => h.hotelId === req.params.id);
    if (!hotel) {
      res.status(404).json({ error: 'Hotel not found.' });
      return;
    }
    const review: StoredReview = {
      reviewId: `REV-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      hotelId: hotel.hotelId,
      userId: req.authUser!.userId,
      authorName: req.authUser!.fullName,
      rating: numRating,
      comment: String(comment).trim(),
      createdAt: new Date().toISOString(),
    };
    db.reviews.push(review);
    const hotelReviews = db.reviews.filter((r) => r.hotelId === hotel.hotelId);
    hotel.rating =
      Math.round(
        (hotelReviews.reduce((acc, r) => acc + r.rating, 0) / hotelReviews.length) * 100
      ) / 100;
    saveDb(db);
    res.status(201).json({ review, updatedRating: hotel.rating });
  });

  // Profile & Account Settings
  app.put('/api/users/me', requireAuth, (req: AuthedRequest, res) => {
    const { fullName, phone, address, profilePhoto } = req.body ?? {};
    if (!fullName || String(fullName).trim().length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!phone || String(phone).replace(/[^0-9]/g, '').length < 7) {
      res.status(400).json({ error: 'Phone number must contain at least 7 digits.' });
      return;
    }
    let cleanPhoto = '';
    try {
      cleanPhoto = sanitizeImageUrl(profilePhoto);
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : 'Invalid photo URL.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.userId === req.authUser!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.fullName = String(fullName).trim();
    user.phone = String(phone).trim();
    user.address = address ? String(address).trim() : '';
    user.profilePhoto = cleanPhoto;
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.put('/api/users/me/password', requireAuth, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (!currentPassword || !newPassword || String(newPassword).length < 8) {
      res.status(400).json({ error: 'Current password and new password (min 8 chars) are required.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.userId === req.authUser!.userId);
    if (!user || !verifyPassword(String(currentPassword), user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    user.passwordHash = hashPassword(String(newPassword));
    saveDb(db);
    res.json({ message: 'Password updated successfully.' });
  });

  app.put('/api/users/me/settings', requireAuth, (req: AuthedRequest, res) => {
    const { notifyEmail, notifyPromo, profilePublic } = req.body ?? {};
    const db = loadDb();
    const user = db.users.find((u) => u.userId === req.authUser!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.preferences = {
      notifyEmail: Boolean(notifyEmail),
      notifyPromo: Boolean(notifyPromo),
      profilePublic: Boolean(profilePublic),
    };
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/users/me/deactivate', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.userId === req.authUser!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.active = false;
    saveDb(db);
    res.json({ message: 'Account deactivated.' });
  });

  app.delete('/api/users/me', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    db.users = db.users.filter((u) => u.userId !== req.authUser!.userId);
    saveDb(db);
    res.json({ message: 'Account permanently deleted.' });
  });

  // Admin & Staff Operations Routes
  app.get('/api/admin/overview', requireAuth, requireAdminOrStaff, (_req, res) => {
    const db = loadDb();
    const totalRevenue = db.bookings
      .filter((b) => b.status !== 'CANCELLED')
      .reduce((sum, b) => sum + b.totalPrice, 0);
    const occupiedRoomIds = new Set(
      db.bookings.filter((b) => b.status === 'CONFIRMED').map((b) => b.roomId)
    );
    const hotelNameMap = new Map(db.hotels.map((h) => [h.hotelId, h.name]));

    res.json({
      stats: {
        totalBookings: db.bookings.length,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        occupiedRooms: occupiedRoomIds.size,
        availableRooms: Math.max(0, db.rooms.length - occupiedRoomIds.size),
        totalHotels: db.hotels.length,
        totalCustomers: db.users.filter((u) => u.role === 'CUSTOMER').length,
      },
      hotels: db.hotels,
      rooms: db.rooms.map((r) => ({ ...r, hotelName: hotelNameMap.get(r.hotelId) ?? 'Unknown' })),
      bookings: [...db.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      customers: db.users.map(sanitizeUser),
      catalogSourceSummary: {
        demoCount: db.hotels.filter((h) => h.dataSource === 'DEMO_CATALOG').length,
        externalCount: db.hotels.filter((h) => h.dataSource === 'EXTERNAL_FEED').length,
      },
    });
  });

  app.post('/api/admin/hotels', requireAuth, requireAdminOrStaff, (req, res) => {
    const {
      name,
      description,
      address,
      city,
      country,
      latitude,
      longitude,
      popularityScore,
      facilities,
      imageUrl,
      dataSource,
    } = req.body ?? {};
    if (!name || !address || !city) {
      res.status(400).json({ error: 'Hotel name, address, and city are required.' });
      return;
    }
    let cleanImg = '/src/assets/images/hero_aurelia_grand_1796229295278.jpg';
    try {
      if (imageUrl) cleanImg = sanitizeImageUrl(imageUrl);
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : 'Invalid image URL.' });
      return;
    }

    const db = loadDb();
    const hotel: StoredHotel = {
      hotelId: `HTL-${db.hotels.length + 1}-${crypto.randomInt(10, 99)}`,
      name: String(name).trim(),
      description: description ? String(description).trim() : 'Boutique Indian hospitality property.',
      location: {
        address: String(address).trim(),
        city: String(city).trim(),
        country: country ? String(country).trim() : 'India',
        latitude: Number(latitude) || 19.076,
        longitude: Number(longitude) || 72.8777,
        nearbyLandmarks: [
          { name: `${String(city).trim()} Heritage Square`, distance: '0.4 km', category: 'Landmark' },
        ],
      },
      rating: 4.85,
      popularityScore: Math.min(100, Math.max(1, Number(popularityScore) || 88)),
      facilities: Array.isArray(facilities)
        ? facilities
        : String(facilities || 'Concierge, High-Speed Wi-Fi')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      images: [cleanImg],
      dataSource: dataSource === 'EXTERNAL_FEED' ? 'EXTERNAL_FEED' : 'DEMO_CATALOG',
    };
    db.hotels.push(hotel);
    saveDb(db);
    res.status(201).json({ hotel });
  });

  app.post('/api/admin/rooms', requireAuth, requireAdminOrStaff, (req, res) => {
    const { hotelId, roomNumber, roomType, pricePerNight, capacity, facilities } = req.body ?? {};
    const price = Number(pricePerNight);
    const cap = Number(capacity);
    if (!hotelId || !roomNumber || !['Single', 'Double', 'Suite'].includes(roomType) || price <= 0 || cap <= 0) {
      res.status(400).json({ error: 'Valid hotel, room number, type, positive price, and capacity required.' });
      return;
    }
    const db = loadDb();
    if (!db.hotels.some((h) => h.hotelId === hotelId)) {
      res.status(404).json({ error: 'Hotel not found.' });
      return;
    }
    const room: StoredRoom = {
      roomId: `RM-${crypto.randomInt(1000, 9999)}`,
      hotelId,
      roomNumber: String(roomNumber).trim(),
      roomType,
      pricePerNight: price,
      capacity: cap,
      available: true,
      facilities: String(facilities || 'Luxury bedding, En-suite bath, Wi-Fi')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      imageUrl:
        roomType === 'Suite'
          ? '/src/assets/images/room_presidential_suite_1796229295958.jpg'
          : '/src/assets/images/room_deluxe_king_1796229296038.jpg',
    };
    db.rooms.push(room);
    saveDb(db);
    res.status(201).json({ room });
  });

  app.put('/api/admin/rooms/:id', requireAuth, requireAdminOrStaff, (req, res) => {
    const { pricePerNight, available } = req.body ?? {};
    const price = Number(pricePerNight);
    if (Number.isNaN(price) || price <= 0) {
      res.status(400).json({ error: 'Nightly price must be strictly positive.' });
      return;
    }
    const db = loadDb();
    const room = db.rooms.find((r) => r.roomId === req.params.id);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    room.pricePerNight = price;
    if (typeof available === 'boolean') room.available = available;
    saveDb(db);
    res.json({ room });
  });

  app.patch('/api/admin/bookings/:id/status', requireAuth, requireAdminOrStaff, (req, res) => {
    const { status } = req.body ?? {};
    if (!['CONFIRMED', 'CHECKED_OUT', 'CANCELLED'].includes(status)) {
      res.status(400).json({ error: 'Invalid booking status.' });
      return;
    }
    const db = loadDb();
    const booking = db.bookings.find((b) => b.bookingId === req.params.id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    booking.status = status;
    if (status === 'CANCELLED') {
      booking.payment.paymentStatus = 'REFUNDED';
    } else {
      booking.payment.paymentStatus = 'PAID';
    }
    saveDb(db);
    res.json({ booking });
  });

  // External Hotel API Feed Sync Demo (Clearly separated from DEMO_CATALOG)
  app.post('/api/admin/catalog/sync-external', requireAuth, requireAdminOrStaff, (_req, res) => {
    const db = loadDb();
    const exists = db.hotels.some((h) => h.hotelId === 'HTL-EXT-1');
    if (!exists) {
      db.hotels.push({
        hotelId: 'HTL-EXT-1',
        name: 'Malabar Heritage Pavilion',
        description:
          'Teak-and-laterite coastal estate overlooking Fort Kochi harbour with backwater sunset cruises and Kerala Ayurvedic spa.',
        location: {
          address: '1/268 Parade Road, Fort Kochi, Kerala 682001',
          city: 'Kochi',
          country: 'India',
          latitude: 9.9658,
          longitude: 76.2421,
          nearbyLandmarks: [
            { name: 'Chinese Fishing Nets', distance: '0.3 km', category: 'Heritage' },
            { name: 'Mattancherry Palace', distance: '2.1 km', category: 'Historic' },
          ],
        },
        rating: 4.88,
        popularityScore: 89,
        facilities: ['Backwater Cruises', 'Kerala Spa', 'Tea Pavilion', 'Private Concierge'],
        images: ['/src/assets/images/hotel_solaris_bay_1796229295344.jpg'],
        dataSource: 'EXTERNAL_FEED',
      });
      db.rooms.push({
        roomId: 'RM-EXT-101',
        hotelId: 'HTL-EXT-1',
        roomNumber: '104',
        roomType: 'Suite',
        pricePerNight: 18500,
        capacity: 2,
        available: true,
        facilities: ['Teak veranda', 'Private courtyard plunge bath', 'Harbour view'],
        imageUrl: '/src/assets/images/room_presidential_suite_1796229295958.jpg',
      });
      saveDb(db);
    }
    res.json({ synced: true, message: 'Malabar Heritage Pavilion added to catalog.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Aurelia Grand HMS server running on http://0.0.0.0:${port}`);
  });
}

startServer();

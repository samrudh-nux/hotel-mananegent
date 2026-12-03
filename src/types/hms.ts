export type UserRole = 'CUSTOMER' | 'STAFF' | 'ADMIN';
export type RoomType = 'Single' | 'Double' | 'Suite';
export type BookingStatus = 'CONFIRMED' | 'CHECKED_OUT' | 'CANCELLED';
export type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'UPI' | 'BANK_TRANSFER';
export type PaymentStatus = 'PAID' | 'PENDING' | 'REFUNDED';
export type HotelDataSource = 'DEMO_CATALOG' | 'EXTERNAL_FEED';

export interface UserPreferences {
  notifyEmail: boolean;
  notifyPromo: boolean;
  profilePublic: boolean;
}

export interface UserProfile {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  profilePhoto: string;
  role: UserRole;
  preferences: UserPreferences;
  active: boolean;
  createdAt: string;
}

export interface HotelLocation {
  address: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  nearbyLandmarks: { name: string; distance: string; category: string }[];
}

export interface RoomRecord {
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

export interface ReviewRecord {
  reviewId: string;
  hotelId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface HotelRecord {
  hotelId: string;
  name: string;
  description: string;
  location: HotelLocation;
  rating: number;
  popularityScore: number;
  facilities: string[];
  images: string[];
  dataSource: HotelDataSource;
}

export interface HotelWithAvailability extends HotelRecord {
  rooms: (RoomRecord & { isAvailableForDates: boolean })[];
  reviews: ReviewRecord[];
  startingPrice: number;
}

export interface PaymentRecord {
  paymentId: string;
  bookingId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paidAt: string;
}

export interface BookingRecord {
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
  payment: PaymentRecord;
  createdAt: string;
}

export interface AdminOverviewData {
  stats: {
    totalBookings: number;
    totalRevenue: number;
    occupiedRooms: number;
    availableRooms: number;
    totalHotels: number;
    totalCustomers: number;
  };
  hotels: HotelRecord[];
  rooms: (RoomRecord & { hotelName: string })[];
  bookings: BookingRecord[];
  customers: UserProfile[];
  catalogSourceSummary: {
    demoCount: number;
    externalCount: number;
  };
}

import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Save, Terminal } from 'lucide-react';
import {
  DoubleRoom,
  Guest,
  Hotel,
  HotelException,
  SingleRoom,
  SuiteRoom,
} from '../engine/hotelOopEngine';

interface ConsoleSimulatorProps {
  hotel: Hotel;
  onHotelMutated: () => void;
  onSaveDisk: () => void;
  onResetHotel: () => void;
}

type ConsoleStep =
  | 'MENU'
  | 'EXITED'
  | 'ADD_ROOM_TYPE'
  | 'ADD_ROOM_NUM'
  | 'ADD_ROOM_PRICE'
  | 'ADD_ROOM_FLOOR'
  | 'ADD_SINGLE_DESK'
  | 'ADD_SINGLE_BED'
  | 'ADD_DOUBLE_EXTRABED'
  | 'ADD_DOUBLE_BALCONY'
  | 'ADD_SUITE_JACUZZI'
  | 'ADD_SUITE_LOUNGE'
  | 'BOOK_CHECKIN'
  | 'BOOK_CHECKOUT'
  | 'BOOK_ROOM_NUM'
  | 'BOOK_GUEST_NAME'
  | 'BOOK_GUEST_EMAIL'
  | 'BOOK_GUEST_PHONE'
  | 'BOOK_GUEST_GOVID'
  | 'CANCEL_ID'
  | 'CHECKOUT_ID'
  | 'CHECKOUT_EXTRA_ASK'
  | 'CHECKOUT_EXTRA_DESC'
  | 'CHECKOUT_EXTRA_AMT';

interface DraftRoom {
  type?: number;
  roomNumber?: number;
  price?: number;
  floor?: number;
  flag1?: boolean;
}

interface DraftBooking {
  checkIn?: string;
  checkOut?: string;
  roomNumber?: number;
  name?: string;
  email?: string;
  phone?: string;
}

interface DraftCheckout {
  bookingId?: string;
  extras: Record<string, number>;
  pendingDesc?: string;
}

interface ConsoleLine {
  id: number;
  kind: 'stdout' | 'stdin' | 'error' | 'success';
  text: string;
}

const MENU_TEXT = [
  '---------------- MAIN MENU ----------------',
  '1. Add Room',
  '2. View All Rooms',
  '3. Book Room',
  '4. Cancel Booking',
  '5. Check-Out & Generate Bill',
  '6. View Reports & Bookings',
  '7. Save Data to Disk',
  '0. Save & Exit',
  '-------------------------------------------',
].join('\n');

export const ConsoleSimulator: React.FC<ConsoleSimulatorProps> = ({
  hotel,
  onHotelMutated,
  onSaveDisk,
  onResetHotel,
}) => {
  const [lines, setLines] = useState<ConsoleLine[]>(() => [
    { id: 1, kind: 'stdout', text: `Welcome to ${hotel.hotelName} Management System` },
    { id: 2, kind: 'stdout', text: MENU_TEXT },
  ]);
  const [step, setStep] = useState<ConsoleStep>('MENU');
  const [inputValue, setInputValue] = useState('');
  const [draftRoom, setDraftRoom] = useState<DraftRoom>({});
  const [draftBooking, setDraftBooking] = useState<DraftBooking>({});
  const [draftCheckout, setDraftCheckout] = useState<DraftCheckout>({ extras: {} });
  const [latestInvoice, setLatestInvoice] = useState<string>(() => {
    const first = hotel.getBookings()[0];
    return first ? first.generateFormattedBill() : '';
  });

  const lineCounter = useRef(3);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const appendLine = (text: string, kind: ConsoleLine['kind'] = 'stdout') => {
    const id = lineCounter.current++;
    setLines((prev) => [...prev, { id, kind, text }]);
  };

  const getPromptLabel = (currentStep: ConsoleStep): string => {
    switch (currentStep) {
      case 'MENU':
        return 'Select an option (0-7): ';
      case 'EXITED':
        return 'JVM terminated (type "run" to restart Main.main): ';
      case 'ADD_ROOM_TYPE':
        return 'Choose room type (1-3): ';
      case 'ADD_ROOM_NUM':
        return 'Enter room number (1-9999): ';
      case 'ADD_ROOM_PRICE':
        return 'Enter base nightly price ($): ';
      case 'ADD_ROOM_FLOOR':
        return 'Enter floor number (1-100): ';
      case 'ADD_SINGLE_DESK':
        return 'Includes work desk? (y/n): ';
      case 'ADD_SINGLE_BED':
        return 'Bed size (Twin/Queen/King): ';
      case 'ADD_DOUBLE_EXTRABED':
        return 'Extra rollaway bed? (y/n): ';
      case 'ADD_DOUBLE_BALCONY':
        return 'Has private balcony? (y/n): ';
      case 'ADD_SUITE_JACUZZI':
        return 'Includes hydro-spa jacuzzi? (y/n): ';
      case 'ADD_SUITE_LOUNGE':
        return 'Executive lounge access? (y/n): ';
      case 'BOOK_CHECKIN':
        return 'Check-in date (YYYY-MM-DD): ';
      case 'BOOK_CHECKOUT':
        return 'Check-out date (YYYY-MM-DD): ';
      case 'BOOK_ROOM_NUM':
        return 'Enter room number to book: ';
      case 'BOOK_GUEST_NAME':
        return 'Guest full name: ';
      case 'BOOK_GUEST_EMAIL':
        return 'Guest email: ';
      case 'BOOK_GUEST_PHONE':
        return 'Guest phone: ';
      case 'BOOK_GUEST_GOVID':
        return 'Passport / Government ID: ';
      case 'CANCEL_ID':
        return 'Enter Booking ID to cancel (e.g. BK-1001): ';
      case 'CHECKOUT_ID':
        return 'Enter Booking ID for check-out (e.g. BK-1001): ';
      case 'CHECKOUT_EXTRA_ASK':
        return 'Add an extra charge (Room Service / Spa / Minibar)? (y/n): ';
      case 'CHECKOUT_EXTRA_DESC':
        return 'Charge description: ';
      case 'CHECKOUT_EXTRA_AMT':
        return 'Charge amount ($): ';
    }
  };

  const returnToMenu = () => {
    setStep('MENU');
    appendLine(MENU_TEXT, 'stdout');
  };

  const parseStrictInt = (raw: string): number | null => {
    if (!/^-?\d+$/.test(raw)) return null;
    return Number.parseInt(raw, 10);
  };

  const parseStrictDouble = (raw: string): number | null => {
    if (!/^-?\d+(\.\d+)?$/.test(raw)) return null;
    const n = Number.parseFloat(raw);
    return Number.isNaN(n) ? null : n;
  };

  const parseBooleanInput = (raw: string): boolean | null => {
    const low = raw.toLowerCase();
    if (low === 'y' || low === 'yes') return true;
    if (low === 'n' || low === 'no') return false;
    return null;
  };

  const isIsoDate = (raw: string): boolean => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
    const d = new Date(`${raw}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === raw;
  };

  const handleDomainError = (err: unknown) => {
    if (err instanceof HotelException) {
      appendLine(`[HOTEL ERROR - ${err.errorCode}] ${err.message}`, 'error');
    } else if (err instanceof Error) {
      appendLine(`[VALIDATION ERROR] ${err.message}`, 'error');
    } else {
      appendLine(`[UNEXPECTED ERROR] ${String(err)}`, 'error');
    }
    returnToMenu();
  };

  // Process a single line of stdin faithfully matching Main.java
  const processLine = (
    rawInput: string,
    stateSnapshot?: {
      step: ConsoleStep;
      draftRoom: DraftRoom;
      draftBooking: DraftBooking;
      draftCheckout: DraftCheckout;
    }
  ): {
    step: ConsoleStep;
    draftRoom: DraftRoom;
    draftBooking: DraftBooking;
    draftCheckout: DraftCheckout;
  } => {
    const currentStep = stateSnapshot?.step ?? step;
    const curRoom = stateSnapshot?.draftRoom ?? draftRoom;
    const curBooking = stateSnapshot?.draftBooking ?? draftBooking;
    const curCheckout = stateSnapshot?.draftCheckout ?? draftCheckout;
    const trimmed = rawInput.trim();

    appendLine(`${getPromptLabel(currentStep)}${trimmed}`, 'stdin');

    if (currentStep === 'EXITED') {
      if (trimmed.toLowerCase() === 'run') {
        appendLine(`Welcome to ${hotel.hotelName} Management System`, 'stdout');
        appendLine(MENU_TEXT, 'stdout');
        return { step: 'MENU', draftRoom: {}, draftBooking: {}, draftCheckout: { extras: {} } };
      }
      appendLine('Process finished with exit code 0. Type "run" to start Main.main again.', 'stdout');
      return { step: 'EXITED', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
    }

    try {
      switch (currentStep) {
        case 'MENU': {
          const choice = parseStrictInt(trimmed);
          if (choice === null) {
            appendLine('[INPUT ERROR] Please enter a valid integer.', 'error');
            return { step: 'MENU', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          if (choice === 1) {
            appendLine('Room Types: 1 = Single, 2 = Double, 3 = Suite', 'stdout');
            return { step: 'ADD_ROOM_TYPE', draftRoom: {}, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          if (choice === 2) {
            appendLine('\n--- Room Inventory ---', 'stdout');
            const rooms = hotel.getAllRooms();
            if (rooms.length === 0) {
              appendLine('No rooms registered.', 'stdout');
            } else {
              rooms.forEach((r) => appendLine(`${r.toString()} | Amenities: ${r.getAmenitiesSummary()}`, 'stdout'));
            }
            appendLine(MENU_TEXT, 'stdout');
            return { step: 'MENU', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          if (choice === 3) {
            return { step: 'BOOK_CHECKIN', draftRoom: curRoom, draftBooking: {}, draftCheckout: curCheckout };
          }
          if (choice === 4) {
            return { step: 'CANCEL_ID', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          if (choice === 5) {
            return {
              step: 'CHECKOUT_ID',
              draftRoom: curRoom,
              draftBooking: curBooking,
              draftCheckout: { extras: {} },
            };
          }
          if (choice === 6) {
            appendLine('\n' + hotel.generateSummaryReport(), 'stdout');
            appendLine('\n--- All Bookings ---', 'stdout');
            const bookings = hotel.getBookings();
            if (bookings.length === 0) {
              appendLine('No bookings recorded yet.', 'stdout');
            } else {
              bookings.forEach((b) => {
                appendLine(
                  `  ${b.bookingId} | ${b.reservation.reservationId} | Room #${b.reservation.room.roomNumber} (${b.reservation.room.getRoomType()}) | Guest: ${b.reservation.guest.fullName} | ${b.reservation.checkInDate} -> ${b.reservation.checkOutDate} | Total: $${b.calculateTotalBill().toFixed(2)} | ${b.reservation.status}`,
                  'stdout'
                );
              });
            }
            appendLine(MENU_TEXT, 'stdout');
            return { step: 'MENU', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          if (choice === 7) {
            onSaveDisk();
            appendLine('Hotel data saved to data/hotel_state.ser and CSV snapshots.', 'success');
            appendLine(MENU_TEXT, 'stdout');
            return { step: 'MENU', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          if (choice === 0) {
            onSaveDisk();
            appendLine('Hotel data saved to data/hotel_state.ser and CSV snapshots.', 'success');
            appendLine('Session saved. Goodbye!', 'success');
            return { step: 'EXITED', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          appendLine('[ERROR] Invalid menu option. Choose between 0 and 7.', 'error');
          appendLine(MENU_TEXT, 'stdout');
          return { step: 'MENU', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
        }

        case 'ADD_ROOM_TYPE': {
          const type = parseStrictInt(trimmed);
          if (type === null) {
            appendLine('[INPUT ERROR] Please enter a valid integer.', 'error');
            return { step: 'ADD_ROOM_TYPE', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          if (type < 1 || type > 3) {
            throw new Error('Room type must be 1, 2, or 3.');
          }
          return {
            step: 'ADD_ROOM_NUM',
            draftRoom: { ...curRoom, type },
            draftBooking: curBooking,
            draftCheckout: curCheckout,
          };
        }

        case 'ADD_ROOM_NUM': {
          const roomNumber = parseStrictInt(trimmed);
          if (roomNumber === null) {
            appendLine('[INPUT ERROR] Please enter a valid integer.', 'error');
            return { step: 'ADD_ROOM_NUM', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'ADD_ROOM_PRICE',
            draftRoom: { ...curRoom, roomNumber },
            draftBooking: curBooking,
            draftCheckout: curCheckout,
          };
        }

        case 'ADD_ROOM_PRICE': {
          const price = parseStrictDouble(trimmed);
          if (price === null) {
            appendLine('[INPUT ERROR] Please enter a valid decimal number.', 'error');
            return { step: 'ADD_ROOM_PRICE', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'ADD_ROOM_FLOOR',
            draftRoom: { ...curRoom, price },
            draftBooking: curBooking,
            draftCheckout: curCheckout,
          };
        }

        case 'ADD_ROOM_FLOOR': {
          const floor = parseStrictInt(trimmed);
          if (floor === null) {
            appendLine('[INPUT ERROR] Please enter a valid integer.', 'error');
            return { step: 'ADD_ROOM_FLOOR', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          const nextRoom = { ...curRoom, floor };
          if (curRoom.type === 1) {
            return { step: 'ADD_SINGLE_DESK', draftRoom: nextRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          if (curRoom.type === 2) {
            return { step: 'ADD_DOUBLE_EXTRABED', draftRoom: nextRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return { step: 'ADD_SUITE_JACUZZI', draftRoom: nextRoom, draftBooking: curBooking, draftCheckout: curCheckout };
        }

        case 'ADD_SINGLE_DESK': {
          const desk = parseBooleanInput(trimmed);
          if (desk === null) {
            appendLine("[INPUT ERROR] Please enter 'y' or 'n'.", 'error');
            return { step: 'ADD_SINGLE_DESK', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'ADD_SINGLE_BED',
            draftRoom: { ...curRoom, flag1: desk },
            draftBooking: curBooking,
            draftCheckout: curCheckout,
          };
        }

        case 'ADD_SINGLE_BED': {
          if (!trimmed) {
            appendLine('[INPUT ERROR] Value cannot be empty.', 'error');
            return { step: 'ADD_SINGLE_BED', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          const room = new SingleRoom(curRoom.roomNumber!, curRoom.price!, curRoom.floor!, Boolean(curRoom.flag1), trimmed);
          hotel.addRoom(room);
          onHotelMutated();
          appendLine(`Added: ${room.toString()}`, 'success');
          appendLine(MENU_TEXT, 'stdout');
          return { step: 'MENU', draftRoom: {}, draftBooking: curBooking, draftCheckout: curCheckout };
        }

        case 'ADD_DOUBLE_EXTRABED': {
          const extra = parseBooleanInput(trimmed);
          if (extra === null) {
            appendLine("[INPUT ERROR] Please enter 'y' or 'n'.", 'error');
            return { step: 'ADD_DOUBLE_EXTRABED', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'ADD_DOUBLE_BALCONY',
            draftRoom: { ...curRoom, flag1: extra },
            draftBooking: curBooking,
            draftCheckout: curCheckout,
          };
        }

        case 'ADD_DOUBLE_BALCONY': {
          const balcony = parseBooleanInput(trimmed);
          if (balcony === null) {
            appendLine("[INPUT ERROR] Please enter 'y' or 'n'.", 'error');
            return { step: 'ADD_DOUBLE_BALCONY', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          const room = new DoubleRoom(curRoom.roomNumber!, curRoom.price!, curRoom.floor!, Boolean(curRoom.flag1), balcony);
          hotel.addRoom(room);
          onHotelMutated();
          appendLine(`Added: ${room.toString()}`, 'success');
          appendLine(MENU_TEXT, 'stdout');
          return { step: 'MENU', draftRoom: {}, draftBooking: curBooking, draftCheckout: curCheckout };
        }

        case 'ADD_SUITE_JACUZZI': {
          const jacuzzi = parseBooleanInput(trimmed);
          if (jacuzzi === null) {
            appendLine("[INPUT ERROR] Please enter 'y' or 'n'.", 'error');
            return { step: 'ADD_SUITE_JACUZZI', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'ADD_SUITE_LOUNGE',
            draftRoom: { ...curRoom, flag1: jacuzzi },
            draftBooking: curBooking,
            draftCheckout: curCheckout,
          };
        }

        case 'ADD_SUITE_LOUNGE': {
          const lounge = parseBooleanInput(trimmed);
          if (lounge === null) {
            appendLine("[INPUT ERROR] Please enter 'y' or 'n'.", 'error');
            return { step: 'ADD_SUITE_LOUNGE', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          const room = new SuiteRoom(curRoom.roomNumber!, curRoom.price!, curRoom.floor!, Boolean(curRoom.flag1), lounge);
          hotel.addRoom(room);
          onHotelMutated();
          appendLine(`Added: ${room.toString()}`, 'success');
          appendLine(MENU_TEXT, 'stdout');
          return { step: 'MENU', draftRoom: {}, draftBooking: curBooking, draftCheckout: curCheckout };
        }

        case 'BOOK_CHECKIN': {
          if (!isIsoDate(trimmed)) {
            appendLine('[INPUT ERROR] Invalid date format. Use YYYY-MM-DD (e.g., 2026-12-10).', 'error');
            return { step: 'BOOK_CHECKIN', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'BOOK_CHECKOUT',
            draftRoom: curRoom,
            draftBooking: { ...curBooking, checkIn: trimmed },
            draftCheckout: curCheckout,
          };
        }

        case 'BOOK_CHECKOUT': {
          if (!isIsoDate(trimmed)) {
            appendLine('[INPUT ERROR] Invalid date format. Use YYYY-MM-DD (e.g., 2026-12-14).', 'error');
            return { step: 'BOOK_CHECKOUT', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          const available = hotel.getAvailableRooms(curBooking.checkIn!, trimmed);
          if (available.length === 0) {
            appendLine('No rooms available for the selected date range.', 'stdout');
            appendLine(MENU_TEXT, 'stdout');
            return { step: 'MENU', draftRoom: curRoom, draftBooking: {}, draftCheckout: curCheckout };
          }
          appendLine(`Available rooms for ${curBooking.checkIn} to ${trimmed}:`, 'stdout');
          available.forEach((r) => appendLine(`  ${r.toString()}`, 'stdout'));
          return {
            step: 'BOOK_ROOM_NUM',
            draftRoom: curRoom,
            draftBooking: { ...curBooking, checkOut: trimmed },
            draftCheckout: curCheckout,
          };
        }

        case 'BOOK_ROOM_NUM': {
          const roomNumber = parseStrictInt(trimmed);
          if (roomNumber === null) {
            appendLine('[INPUT ERROR] Please enter a valid integer.', 'error');
            return { step: 'BOOK_ROOM_NUM', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'BOOK_GUEST_NAME',
            draftRoom: curRoom,
            draftBooking: { ...curBooking, roomNumber },
            draftCheckout: curCheckout,
          };
        }

        case 'BOOK_GUEST_NAME': {
          if (!trimmed) {
            appendLine('[INPUT ERROR] Value cannot be empty.', 'error');
            return { step: 'BOOK_GUEST_NAME', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'BOOK_GUEST_EMAIL',
            draftRoom: curRoom,
            draftBooking: { ...curBooking, name: trimmed },
            draftCheckout: curCheckout,
          };
        }

        case 'BOOK_GUEST_EMAIL': {
          if (!trimmed) {
            appendLine('[INPUT ERROR] Value cannot be empty.', 'error');
            return { step: 'BOOK_GUEST_EMAIL', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'BOOK_GUEST_PHONE',
            draftRoom: curRoom,
            draftBooking: { ...curBooking, email: trimmed },
            draftCheckout: curCheckout,
          };
        }

        case 'BOOK_GUEST_PHONE': {
          if (!trimmed) {
            appendLine('[INPUT ERROR] Value cannot be empty.', 'error');
            return { step: 'BOOK_GUEST_PHONE', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'BOOK_GUEST_GOVID',
            draftRoom: curRoom,
            draftBooking: { ...curBooking, phone: trimmed },
            draftCheckout: curCheckout,
          };
        }

        case 'BOOK_GUEST_GOVID': {
          if (!trimmed) {
            appendLine('[INPUT ERROR] Value cannot be empty.', 'error');
            return { step: 'BOOK_GUEST_GOVID', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          const guestId = `G-${Math.floor(10000 + Math.random() * 89999)}`;
          const guest = new Guest(guestId, curBooking.name!, curBooking.email!, curBooking.phone!, trimmed);
          const booking = hotel.bookRoom(curBooking.roomNumber!, guest, curBooking.checkIn!, curBooking.checkOut!);
          onHotelMutated();
          const invoice = booking.generateFormattedBill();
          setLatestInvoice(invoice);
          appendLine('\nBooking Confirmed!', 'success');
          appendLine(invoice, 'stdout');
          appendLine(MENU_TEXT, 'stdout');
          return { step: 'MENU', draftRoom: curRoom, draftBooking: {}, draftCheckout: curCheckout };
        }

        case 'CANCEL_ID': {
          if (!trimmed) {
            appendLine('[INPUT ERROR] Value cannot be empty.', 'error');
            return { step: 'CANCEL_ID', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          hotel.cancelBooking(trimmed);
          onHotelMutated();
          appendLine(`Booking ${trimmed.toUpperCase()} has been cancelled.`, 'success');
          appendLine(MENU_TEXT, 'stdout');
          return { step: 'MENU', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
        }

        case 'CHECKOUT_ID': {
          if (!trimmed) {
            appendLine('[INPUT ERROR] Value cannot be empty.', 'error');
            return { step: 'CHECKOUT_ID', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          // Verify booking exists right away for cleaner feedback
          hotel.findBookingById(trimmed);
          return {
            step: 'CHECKOUT_EXTRA_ASK',
            draftRoom: curRoom,
            draftBooking: curBooking,
            draftCheckout: { bookingId: trimmed, extras: {} },
          };
        }

        case 'CHECKOUT_EXTRA_ASK': {
          const addExtra = parseBooleanInput(trimmed);
          if (addExtra === null) {
            appendLine("[INPUT ERROR] Please enter 'y' or 'n'.", 'error');
            return { step: 'CHECKOUT_EXTRA_ASK', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          if (addExtra) {
            return { step: 'CHECKOUT_EXTRA_DESC', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          const invoice = hotel.checkOutGuest(curCheckout.bookingId!, curCheckout.extras);
          onHotelMutated();
          setLatestInvoice(invoice);
          appendLine('\nCheck-Out Complete. Final Invoice:', 'success');
          appendLine(invoice, 'stdout');
          appendLine(MENU_TEXT, 'stdout');
          return { step: 'MENU', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: { extras: {} } };
        }

        case 'CHECKOUT_EXTRA_DESC': {
          if (!trimmed) {
            appendLine('[INPUT ERROR] Value cannot be empty.', 'error');
            return { step: 'CHECKOUT_EXTRA_DESC', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          return {
            step: 'CHECKOUT_EXTRA_AMT',
            draftRoom: curRoom,
            draftBooking: curBooking,
            draftCheckout: { ...curCheckout, pendingDesc: trimmed },
          };
        }

        case 'CHECKOUT_EXTRA_AMT': {
          const amount = parseStrictDouble(trimmed);
          if (amount === null) {
            appendLine('[INPUT ERROR] Please enter a valid decimal number.', 'error');
            return { step: 'CHECKOUT_EXTRA_AMT', draftRoom: curRoom, draftBooking: curBooking, draftCheckout: curCheckout };
          }
          const mergedExtras = {
            ...curCheckout.extras,
            [curCheckout.pendingDesc!]: (curCheckout.extras[curCheckout.pendingDesc!] ?? 0) + amount,
          };
          return {
            step: 'CHECKOUT_EXTRA_ASK',
            draftRoom: curRoom,
            draftBooking: curBooking,
            draftCheckout: { bookingId: curCheckout.bookingId, extras: mergedExtras },
          };
        }
      }
    } catch (err) {
      if (err instanceof HotelException) {
        appendLine(`[HOTEL ERROR - ${err.errorCode}] ${err.message}`, 'error');
      } else if (err instanceof Error) {
        appendLine(`[VALIDATION ERROR] ${err.message}`, 'error');
      } else {
        appendLine(`[UNEXPECTED ERROR] ${String(err)}`, 'error');
      }
      appendLine(MENU_TEXT, 'stdout');
      return { step: 'MENU', draftRoom: {}, draftBooking: {}, draftCheckout: { extras: {} } };
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = processLine(inputValue);
    setStep(next.step);
    setDraftRoom(next.draftRoom);
    setDraftBooking(next.draftBooking);
    setDraftCheckout(next.draftCheckout);
    setInputValue('');
  };

  const runScriptedInputs = (inputs: string[]) => {
    let state = {
      step: step === 'EXITED' ? ('MENU' as ConsoleStep) : step,
      draftRoom,
      draftBooking,
      draftCheckout,
    };
    if (step === 'EXITED') {
      state = processLine('run', { step: 'EXITED', draftRoom: {}, draftBooking: {}, draftCheckout: { extras: {} } });
    }
    for (const token of inputs) {
      state = processLine(token, state);
    }
    setStep(state.step);
    setDraftRoom(state.draftRoom);
    setDraftBooking(state.draftBooking);
    setDraftCheckout(state.draftCheckout);
    inputRef.current?.focus();
  };

  const rooms = hotel.getAllRooms();
  const bookings = hotel.getBookings();
  const firstConfirmed = bookings.find((b) => b.reservation.status === 'CONFIRMED');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Console Runner & Live OOP State</h2>
          <p className="mt-1 text-sm text-slate-600">
            Interactive simulation of <span className="font-mono text-slate-800">Main.java</span> menu loop, exception guards, and polymorphic <span className="font-mono text-slate-800">Billable</span> invoice output.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onSaveDisk();
              appendLine('Hotel data saved to data/hotel_state.ser and CSV snapshots.', 'success');
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="h-3.5 w-3.5" />
            Save State
          </button>
          <button
            type="button"
            onClick={() => {
              onResetHotel();
              setLines([
                { id: lineCounter.current++, kind: 'stdout', text: 'Resetting Hotel inventory to initial seed...' },
                { id: lineCounter.current++, kind: 'stdout', text: MENU_TEXT },
              ]);
              setStep('MENU');
              setDraftRoom({});
              setDraftBooking({});
              setDraftCheckout({ extras: {} });
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        </div>
      </div>

      {/* Quick Console Scenarios */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 mr-1">Quick Console Flows:</span>
        <button
          type="button"
          onClick={() => runScriptedInputs(['2'])}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="h-3 w-3" />
          2. View Rooms
        </button>
        <button
          type="button"
          onClick={() => runScriptedInputs(['1', '3', '305', '420', '3', 'y', 'y'])}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="h-3 w-3" />
          1. Add Suite #305
        </button>
        <button
          type="button"
          onClick={() => runScriptedInputs(['1', '1', '199', '-50', '1', 'y', 'Queen'])}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-amber-400 hover:text-amber-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="h-3 w-3" />
          Test Negative Price Validation
        </button>
        <button
          type="button"
          onClick={() =>
            runScriptedInputs([
              '3',
              '2026-12-05',
              '2026-12-06',
              '201',
              'Clara Reyes',
              'clara@example.com',
              '555-0188',
              'P552100',
            ])
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-red-300 hover:text-red-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="h-3 w-3" />
          Test Double-Booking Exception (#201)
        </button>
        {firstConfirmed && (
          <button
            type="button"
            onClick={() =>
              runScriptedInputs(['5', firstConfirmed.bookingId, 'y', 'Minibar & Espresso', '32.50', 'n'])
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-400 hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="h-3 w-3" />
            5. Check-Out {firstConfirmed.bookingId}
          </button>
        )}
        <button
          type="button"
          onClick={() => runScriptedInputs(['6'])}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="h-3 w-3" />
          6. View Reports
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Terminal */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-slate-800 bg-slate-950 text-slate-100 overflow-hidden min-h-[540px]">
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
              <Terminal className="h-3.5 w-3.5 text-blue-400" />
              <span>java -cp out com.hotel.Main</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLines([{ id: lineCounter.current++, kind: 'stdout', text: MENU_TEXT }]);
                setStep('MENU');
              }}
              className="text-xs text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap"
            >
              Clear Output
            </button>
          </div>

          <div
            ref={scrollRef}
            onClick={() => inputRef.current?.focus()}
            className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed space-y-1.5 max-h-[460px] cursor-text"
          >
            {lines.map((line) => (
              <pre
                key={line.id}
                className={`whitespace-pre-wrap break-words ${
                  line.kind === 'error'
                    ? 'text-red-400'
                    : line.kind === 'success'
                      ? 'text-emerald-400'
                      : line.kind === 'stdin'
                        ? 'text-blue-300'
                        : 'text-slate-200'
                }`}
              >
                {line.text}
              </pre>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-800 bg-slate-900 px-4 py-3 font-mono text-xs"
          >
            <span className="text-blue-400 shrink-0">{getPromptLabel(step)}</span>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type input and press Enter..."
              className="flex-1 bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none"
              aria-label="Java console input"
            />
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-sans font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              Enter
            </button>
          </form>
        </div>

        {/* Synchronized In-Memory OOP Collections & Invoice Inspector */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">In-Memory Hotel Collections</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Live state inside <span className="font-mono text-slate-700">HashMap&lt;Integer, Room&gt;</span> and <span className="font-mono text-slate-700">ArrayList&lt;Booking&gt;</span>
            </p>

            <div className="mt-4 grid grid-cols-3 gap-4 border-t border-slate-100 pt-4">
              <div>
                <div className="text-xs text-slate-500">Rooms</div>
                <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{rooms.length}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Bookings</div>
                <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{bookings.length}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Guests</div>
                <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{hotel.getGuests().length}</div>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4 space-y-2 max-h-[160px] overflow-y-auto">
              {bookings.map((b) => (
                <div
                  key={b.bookingId}
                  onClick={() => setLatestInvoice(b.generateFormattedBill())}
                  className="flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-medium text-slate-900 truncate">
                      {b.bookingId} · Room #{b.reservation.room.roomNumber} ({b.reservation.room.getRoomType()})
                    </div>
                    <div className="text-slate-500 truncate">
                      {b.reservation.guest.fullName} · {b.reservation.checkInDate} to {b.reservation.checkOutDate}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-medium text-slate-900 tabular-nums">
                      ${b.calculateTotalBill().toFixed(2)}
                    </div>
                    <div
                      className={`text-[11px] font-medium ${
                        b.reservation.status === 'CONFIRMED'
                          ? 'text-blue-700'
                          : b.reservation.status === 'CHECKED_OUT'
                            ? 'text-emerald-700'
                            : 'text-red-600'
                      }`}
                    >
                      {b.reservation.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 rounded-xl border border-slate-200 bg-white p-5 flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Formatted Billable Output</h3>
              <span className="text-xs font-mono text-slate-500">Billable.generateFormattedBill()</span>
            </div>
            <pre className="mt-3 flex-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-[11px] leading-relaxed text-slate-800">
              {latestInvoice || 'Select a booking or run check-out to inspect the formatted Billable invoice.'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

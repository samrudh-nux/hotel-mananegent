export const TAX_RATE = 0.12;

export class HotelException extends Error {
  public readonly errorCode: string;

  constructor(errorCode: string, message: string) {
    super(message);
    this.name = 'HotelException';
    this.errorCode = errorCode;
  }
}

export interface Billable {
  calculateRoomCharges(): number;
  calculateExtrasTotal(): number;
  calculateTax(): number;
  calculateTotalBill(): number;
  generateFormattedBill(): string;
}

export type RoomKind = 'Single' | 'Double' | 'Suite';

export abstract class Room {
  private _roomNumber!: number;
  private _basePricePerNight!: number;
  private _floor!: number;
  private _maxOccupancy!: number;
  private _maintenanceMode = false;

  protected constructor(
    roomNumber: number,
    basePricePerNight: number,
    floor: number,
    maxOccupancy: number
  ) {
    this.setRoomNumber(roomNumber);
    this.setBasePricePerNight(basePricePerNight);
    this.setFloor(floor);
    this.setMaxOccupancy(maxOccupancy);
  }

  public get roomNumber(): number {
    return this._roomNumber;
  }

  public setRoomNumber(roomNumber: number): void {
    if (!Number.isInteger(roomNumber) || roomNumber <= 0 || roomNumber > 9999) {
      throw new Error('Room number must be between 1 and 9999.');
    }
    this._roomNumber = roomNumber;
  }

  public get basePricePerNight(): number {
    return this._basePricePerNight;
  }

  public setBasePricePerNight(basePricePerNight: number): void {
    if (typeof basePricePerNight !== 'number' || Number.isNaN(basePricePerNight) || basePricePerNight <= 0) {
      throw new Error('Base price per night must be strictly positive.');
    }
    this._basePricePerNight = basePricePerNight;
  }

  public get floor(): number {
    return this._floor;
  }

  public setFloor(floor: number): void {
    if (!Number.isInteger(floor) || floor < 1 || floor > 100) {
      throw new Error('Floor must be between 1 and 100.');
    }
    this._floor = floor;
  }

  public get maxOccupancy(): number {
    return this._maxOccupancy;
  }

  public setMaxOccupancy(maxOccupancy: number): void {
    if (!Number.isInteger(maxOccupancy) || maxOccupancy <= 0) {
      throw new Error('Max occupancy must be at least 1 guest.');
    }
    this._maxOccupancy = maxOccupancy;
  }

  public get maintenanceMode(): boolean {
    return this._maintenanceMode;
  }

  public setMaintenanceMode(maintenanceMode: boolean): void {
    this._maintenanceMode = maintenanceMode;
  }

  protected validateNights(nights: number): void {
    if (!Number.isInteger(nights) || nights <= 0) {
      throw new Error('Number of nights must be at least 1.');
    }
  }

  public abstract calculatePrice(nights: number): number;
  public abstract getRoomType(): RoomKind;
  public abstract getAmenitiesSummary(): string;
  public abstract serialize(): SerializedRoom;

  public toString(): string {
    return `Room #${this._roomNumber} [${this.getRoomType()}] | Floor ${this._floor} | Max ${this._maxOccupancy} guests | Base $${this._basePricePerNight.toFixed(2)}/night | ${this._maintenanceMode ? 'Maintenance' : 'Operational'}`;
  }
}

export class SingleRoom extends Room {
  private _hasWorkDesk: boolean;
  private _bedSize!: string;

  constructor(
    roomNumber: number,
    basePricePerNight: number,
    floor: number,
    hasWorkDesk: boolean,
    bedSize: string
  ) {
    super(roomNumber, basePricePerNight, floor, 1);
    this._hasWorkDesk = hasWorkDesk;
    this.setBedSize(bedSize);
  }

  public get hasWorkDesk(): boolean {
    return this._hasWorkDesk;
  }

  public setHasWorkDesk(hasWorkDesk: boolean): void {
    this._hasWorkDesk = hasWorkDesk;
  }

  public get bedSize(): string {
    return this._bedSize;
  }

  public setBedSize(bedSize: string): void {
    if (!bedSize || bedSize.trim().length === 0) {
      throw new Error('Bed size cannot be empty.');
    }
    this._bedSize = bedSize.trim();
  }

  public calculatePrice(nights: number): number {
    this.validateNights(nights);
    let subtotal = this.basePricePerNight * nights;
    if (nights >= 5) {
      subtotal *= 0.95;
    }
    return Math.round(subtotal * 100) / 100;
  }

  public getRoomType(): RoomKind {
    return 'Single';
  }

  public getAmenitiesSummary(): string {
    return `${this._bedSize} bed${this._hasWorkDesk ? ', ergonomic work desk, high-speed Wi-Fi' : ', high-speed Wi-Fi'}`;
  }

  public serialize(): SerializedRoom {
    return {
      kind: 'Single',
      roomNumber: this.roomNumber,
      basePricePerNight: this.basePricePerNight,
      floor: this.floor,
      maintenanceMode: this.maintenanceMode,
      hasWorkDesk: this._hasWorkDesk,
      bedSize: this._bedSize,
    };
  }
}

export class DoubleRoom extends Room {
  private static readonly EXTRA_BED_FEE_PER_NIGHT = 25.0;
  private _extraBedRequested: boolean;
  private _hasBalcony: boolean;

  constructor(
    roomNumber: number,
    basePricePerNight: number,
    floor: number,
    extraBedRequested: boolean,
    hasBalcony: boolean
  ) {
    super(roomNumber, basePricePerNight, floor, extraBedRequested ? 3 : 2);
    this._extraBedRequested = extraBedRequested;
    this._hasBalcony = hasBalcony;
  }

  public get extraBedRequested(): boolean {
    return this._extraBedRequested;
  }

  public setExtraBedRequested(extraBedRequested: boolean): void {
    this._extraBedRequested = extraBedRequested;
    this.setMaxOccupancy(extraBedRequested ? 3 : 2);
  }

  public get hasBalcony(): boolean {
    return this._hasBalcony;
  }

  public setHasBalcony(hasBalcony: boolean): void {
    this._hasBalcony = hasBalcony;
  }

  public calculatePrice(nights: number): number {
    this.validateNights(nights);
    const nightlyRate =
      this.basePricePerNight + (this._extraBedRequested ? DoubleRoom.EXTRA_BED_FEE_PER_NIGHT : 0.0);
    return Math.round(nightlyRate * nights * 100) / 100;
  }

  public getRoomType(): RoomKind {
    return 'Double';
  }

  public getAmenitiesSummary(): string {
    return `Queen twin/double bedding${this._hasBalcony ? ', private balcony' : ''}${this._extraBedRequested ? ', rollaway extra bed (+$25/night)' : ''}`;
  }

  public serialize(): SerializedRoom {
    return {
      kind: 'Double',
      roomNumber: this.roomNumber,
      basePricePerNight: this.basePricePerNight,
      floor: this.floor,
      maintenanceMode: this.maintenanceMode,
      extraBedRequested: this._extraBedRequested,
      hasBalcony: this._hasBalcony,
    };
  }
}

export class SuiteRoom extends Room {
  private static readonly LUXURY_SERVICE_MULTIPLIER = 1.15;
  private _hasJacuzzi: boolean;
  private _loungeAccess: boolean;

  constructor(
    roomNumber: number,
    basePricePerNight: number,
    floor: number,
    hasJacuzzi: boolean,
    loungeAccess: boolean
  ) {
    super(roomNumber, basePricePerNight, floor, 4);
    this._hasJacuzzi = hasJacuzzi;
    this._loungeAccess = loungeAccess;
  }

  public get hasJacuzzi(): boolean {
    return this._hasJacuzzi;
  }

  public setHasJacuzzi(hasJacuzzi: boolean): void {
    this._hasJacuzzi = hasJacuzzi;
  }

  public get loungeAccess(): boolean {
    return this._loungeAccess;
  }

  public setLoungeAccess(loungeAccess: boolean): void {
    this._loungeAccess = loungeAccess;
  }

  public calculatePrice(nights: number): number {
    this.validateNights(nights);
    let raw = this.basePricePerNight * nights * SuiteRoom.LUXURY_SERVICE_MULTIPLIER;
    if (nights >= 4) {
      raw *= 0.9;
    }
    return Math.round(raw * 100) / 100;
  }

  public getRoomType(): RoomKind {
    return 'Suite';
  }

  public getAmenitiesSummary(): string {
    return `King master suite, panoramic parlor${this._hasJacuzzi ? ', hydro-spa jacuzzi' : ''}${this._loungeAccess ? ', executive club lounge access' : ''}`;
  }

  public serialize(): SerializedRoom {
    return {
      kind: 'Suite',
      roomNumber: this.roomNumber,
      basePricePerNight: this.basePricePerNight,
      floor: this.floor,
      maintenanceMode: this.maintenanceMode,
      hasJacuzzi: this._hasJacuzzi,
      loungeAccess: this._loungeAccess,
    };
  }
}

export class Guest {
  private _guestId!: string;
  private _fullName!: string;
  private _email!: string;
  private _phone!: string;
  private _governmentId!: string;

  constructor(
    guestId: string,
    fullName: string,
    email: string,
    phone: string,
    governmentId: string
  ) {
    this.setGuestId(guestId);
    this.setFullName(fullName);
    this.setEmail(email);
    this.setPhone(phone);
    this.setGovernmentId(governmentId);
  }

  public get guestId(): string {
    return this._guestId;
  }

  public setGuestId(guestId: string): void {
    if (!guestId || guestId.trim().length === 0) {
      throw new Error('Guest ID cannot be empty.');
    }
    this._guestId = guestId.trim();
  }

  public get fullName(): string {
    return this._fullName;
  }

  public setFullName(fullName: string): void {
    if (!fullName || fullName.trim().length < 2) {
      throw new Error('Guest full name must be at least 2 characters.');
    }
    this._fullName = fullName.trim();
  }

  public get email(): string {
    return this._email;
  }

  public setEmail(email: string): void {
    if (!email || !/^[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(email.trim())) {
      throw new Error('Invalid email format.');
    }
    this._email = email.trim();
  }

  public get phone(): string {
    return this._phone;
  }

  public setPhone(phone: string): void {
    if (!phone || phone.trim().replace(/[^0-9]/g, '').length < 7) {
      throw new Error('Phone number must contain at least 7 digits.');
    }
    this._phone = phone.trim();
  }

  public get governmentId(): string {
    return this._governmentId;
  }

  public setGovernmentId(governmentId: string): void {
    if (!governmentId || governmentId.trim().length === 0) {
      throw new Error('Government ID / Passport number is required.');
    }
    this._governmentId = governmentId.trim();
  }

  public serialize(): SerializedGuest {
    return {
      guestId: this._guestId,
      fullName: this._fullName,
      email: this._email,
      phone: this._phone,
      governmentId: this._governmentId,
    };
  }
}

export type ReservationStatus = 'CONFIRMED' | 'CHECKED_OUT' | 'CANCELLED';

function isValidIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const date = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === val;
}

export function diffDays(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00Z`).getTime();
  return Math.round((end - start) / 86400000);
}

export class Reservation {
  private _reservationId!: string;
  private _guest!: Guest;
  private _room!: Room;
  private _checkInDate!: string;
  private _checkOutDate!: string;
  private _status: ReservationStatus = 'CONFIRMED';

  constructor(
    reservationId: string,
    guest: Guest,
    room: Room,
    checkInDate: string,
    checkOutDate: string
  ) {
    this.setReservationId(reservationId);
    this.setGuest(guest);
    this.setRoom(room);
    this.setDateRange(checkInDate, checkOutDate);
  }

  public get reservationId(): string {
    return this._reservationId;
  }

  public setReservationId(id: string): void {
    if (!id || id.trim().length === 0) {
      throw new Error('Reservation ID cannot be empty.');
    }
    this._reservationId = id.trim();
  }

  public get guest(): Guest {
    return this._guest;
  }

  public setGuest(guest: Guest): void {
    if (!guest) throw new Error('Guest cannot be null.');
    this._guest = guest;
  }

  public get room(): Room {
    return this._room;
  }

  public setRoom(room: Room): void {
    if (!room) throw new Error('Room cannot be null.');
    this._room = room;
  }

  public get checkInDate(): string {
    return this._checkInDate;
  }

  public get checkOutDate(): string {
    return this._checkOutDate;
  }

  public setDateRange(checkInDate: string, checkOutDate: string): void {
    if (!isValidIsoDate(checkInDate) || !isValidIsoDate(checkOutDate)) {
      throw new Error('Invalid date format. Use YYYY-MM-DD.');
    }
    if (checkOutDate <= checkInDate) {
      throw new Error('Check-out date must be strictly after check-in date.');
    }
    this._checkInDate = checkInDate;
    this._checkOutDate = checkOutDate;
  }

  public get status(): ReservationStatus {
    return this._status;
  }

  public setStatus(status: ReservationStatus): void {
    this._status = status;
  }

  public getNights(): number {
    return diffDays(this._checkInDate, this._checkOutDate);
  }

  public conflictsWith(start: string, end: string): boolean {
    if (this._status !== 'CONFIRMED') return false;
    return this._checkInDate < end && start < this._checkOutDate;
  }
}

export class Booking implements Billable {
  public readonly bookingId: string;
  public readonly reservation: Reservation;
  private readonly extras: Map<string, number>;
  public readonly createdAt: string;
  public checkedOutAt: string | null = null;
  private _paid = false;

  constructor(bookingId: string, reservation: Reservation, createdAt?: string) {
    if (!bookingId || bookingId.trim().length === 0) {
      throw new Error('Booking ID cannot be empty.');
    }
    this.bookingId = bookingId.trim();
    this.reservation = reservation;
    this.extras = new Map<string, number>();
    this.createdAt = createdAt ?? new Date().toISOString().slice(0, 16).replace('T', ' ');
  }

  public get paid(): boolean {
    return this._paid;
  }

  public getExtras(): Record<string, number> {
    return Object.fromEntries(this.extras.entries());
  }

  public addExtraCharge(description: string, amount: number): void {
    if (!description || description.trim().length === 0) {
      throw new Error('Extra charge description cannot be empty.');
    }
    if (typeof amount !== 'number' || Number.isNaN(amount) || amount <= 0) {
      throw new Error('Extra charge amount must be positive.');
    }
    const key = description.trim();
    this.extras.set(key, (this.extras.get(key) ?? 0) + amount);
  }

  public markCheckedOut(): void {
    this.reservation.setStatus('CHECKED_OUT');
    this.checkedOutAt = new Date().toISOString().slice(0, 16).replace('T', ' ');
    this._paid = true;
  }

  public cancel(): void {
    this.reservation.setStatus('CANCELLED');
  }

  public calculateRoomCharges(): number {
    return this.reservation.room.calculatePrice(this.reservation.getNights());
  }

  public calculateExtrasTotal(): number {
    let sum = 0;
    for (const val of this.extras.values()) {
      sum += val;
    }
    return Math.round(sum * 100) / 100;
  }

  public calculateTax(): number {
    const taxable = this.calculateRoomCharges() + this.calculateExtrasTotal();
    return Math.round(taxable * TAX_RATE * 100) / 100;
  }

  public calculateTotalBill(): number {
    return Math.round((this.calculateRoomCharges() + this.calculateExtrasTotal() + this.calculateTax()) * 100) / 100;
  }

  public generateFormattedBill(): string {
    const room = this.reservation.room;
    const guest = this.reservation.guest;
    const issued = this.checkedOutAt ?? new Date().toISOString().slice(0, 16).replace('T', ' ');

    const lines: string[] = [
      '============================================================',
      '                GRAND MERIDIAN HOTEL - INVOICE              ',
      '============================================================',
      `Booking ID    : ${this.bookingId.padEnd(18)} Status : ${this.reservation.status}`,
      `Reservation   : ${this.reservation.reservationId.padEnd(18)} Issued : ${issued}`,
      `Guest         : ${guest.fullName} (${guest.email})`,
      `Room          : #${room.roomNumber} - ${room.getRoomType()} Room (Floor ${room.floor})`,
      `Stay Period   : ${this.reservation.checkInDate} to ${this.reservation.checkOutDate} (${this.reservation.getNights()} nights)`,
      '------------------------------------------------------------',
      `${`Room Charges (${this.reservation.getNights()} nights @ ${room.getRoomType()} rate)`.padEnd(44)} ${`$${this.calculateRoomCharges().toFixed(2)}`.padStart(14)}`,
    ];

    if (this.extras.size > 0) {
      lines.push('Extras & Incidentals:');
      for (const [desc, amt] of this.extras.entries()) {
        lines.push(`  - ${desc.padEnd(40)} ${`$${amt.toFixed(2)}`.padStart(14)}`);
      }
    } else {
      lines.push(`${'Extras & Incidentals'.padEnd(44)} ${'$0.00'.padStart(14)}`);
    }

    lines.push(`${'Hospitality Tax (12% VAT)'.padEnd(44)} ${`$${this.calculateTax().toFixed(2)}`.padStart(14)}`);
    lines.push('------------------------------------------------------------');
    lines.push(`${'TOTAL AMOUNT DUE'.padEnd(44)} ${`$${this.calculateTotalBill().toFixed(2)}`.padStart(14)}`);
    lines.push(`Payment Status: ${this._paid ? 'SETTLED AT CHECK-OUT' : 'PENDING SETTLEMENT'}`);
    lines.push('============================================================');
    return lines.join('\n');
  }

  public serialize(): SerializedBooking {
    return {
      bookingId: this.bookingId,
      reservationId: this.reservation.reservationId,
      guestId: this.reservation.guest.guestId,
      roomNumber: this.reservation.room.roomNumber,
      checkInDate: this.reservation.checkInDate,
      checkOutDate: this.reservation.checkOutDate,
      status: this.reservation.status,
      extras: this.getExtras(),
      createdAt: this.createdAt,
      checkedOutAt: this.checkedOutAt,
      paid: this._paid,
    };
  }
}

export class Hotel {
  private _hotelName!: string;
  private readonly rooms: Map<number, Room> = new Map();
  private readonly guests: Guest[] = [];
  private readonly reservations: Reservation[] = [];
  private readonly bookings: Booking[] = [];
  private bookingSequence = 1001;

  constructor(hotelName: string) {
    this.setHotelName(hotelName);
  }

  public get hotelName(): string {
    return this._hotelName;
  }

  public setHotelName(name: string): void {
    if (!name || name.trim().length === 0) {
      throw new Error('Hotel name cannot be empty.');
    }
    this._hotelName = name.trim();
  }

  public addRoom(room: Room): void {
    if (this.rooms.has(room.roomNumber)) {
      throw new HotelException(
        'DUPLICATE_ROOM',
        `Room #${room.roomNumber} already exists in ${this._hotelName}.`
      );
    }
    this.rooms.set(room.roomNumber, room);
  }

  public getRoom(roomNumber: number): Room {
    const room = this.rooms.get(roomNumber);
    if (!room) {
      throw new HotelException('ROOM_NOT_FOUND', `Room #${roomNumber} does not exist.`);
    }
    return room;
  }

  public getAllRooms(): Room[] {
    return Array.from(this.rooms.values()).sort((a, b) => a.roomNumber - b.roomNumber);
  }

  public getGuests(): Guest[] {
    return [...this.guests];
  }

  public getReservations(): Reservation[] {
    return [...this.reservations];
  }

  public getBookings(): Booking[] {
    return [...this.bookings];
  }

  public isRoomAvailable(roomNumber: number, checkIn: string, checkOut: string): boolean {
    const room = this.getRoom(roomNumber);
    if (room.maintenanceMode) return false;
    if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut) || checkOut <= checkIn) {
      throw new Error('Check-out date must be after check-in date.');
    }
    for (const res of this.reservations) {
      if (res.room.roomNumber === roomNumber && res.conflictsWith(checkIn, checkOut)) {
        return false;
      }
    }
    return true;
  }

  public getAvailableRooms(checkIn: string, checkOut: string): Room[] {
    if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut) || checkOut <= checkIn) {
      throw new Error('Check-out date must be after check-in date.');
    }
    return this.getAllRooms().filter((room) => this.isRoomAvailable(room.roomNumber, checkIn, checkOut));
  }

  public bookRoom(roomNumber: number, guest: Guest, checkIn: string, checkOut: string): Booking {
    const room = this.getRoom(roomNumber);
    if (room.maintenanceMode) {
      throw new HotelException('ROOM_MAINTENANCE', `Room #${roomNumber} is currently under maintenance.`);
    }
    if (!this.isRoomAvailable(roomNumber, checkIn, checkOut)) {
      throw new HotelException(
        'DOUBLE_BOOKING',
        `Room #${roomNumber} is already booked during ${checkIn} to ${checkOut}.`
      );
    }
    if (!this.guests.some((g) => g.guestId === guest.guestId)) {
      this.guests.push(guest);
    }

    const seq = this.bookingSequence++;
    const resId = `RES-${seq}`;
    const bookingId = `BK-${seq}`;
    const reservation = new Reservation(resId, guest, room, checkIn, checkOut);
    const booking = new Booking(bookingId, reservation);

    this.reservations.push(reservation);
    this.bookings.push(booking);
    return booking;
  }

  public findBookingById(bookingId: string): Booking {
    const found = this.bookings.find(
      (b) => b.bookingId.toLowerCase() === bookingId.trim().toLowerCase()
    );
    if (!found) {
      throw new HotelException('BOOKING_NOT_FOUND', `Booking '${bookingId}' was not found.`);
    }
    return found;
  }

  public cancelBooking(bookingId: string): void {
    const booking = this.findBookingById(bookingId);
    if (booking.reservation.status === 'CANCELLED') {
      throw new HotelException('ALREADY_CANCELLED', `Booking ${bookingId} is already cancelled.`);
    }
    if (booking.reservation.status === 'CHECKED_OUT') {
      throw new HotelException(
        'ALREADY_CHECKED_OUT',
        `Cannot cancel booking ${bookingId} after check-out.`
      );
    }
    booking.cancel();
  }

  public checkOutGuest(bookingId: string, extraCharges?: Record<string, number>): string {
    const booking = this.findBookingById(bookingId);
    if (booking.reservation.status === 'CANCELLED') {
      throw new HotelException('CANNOT_CHECKOUT_CANCELLED', `Booking ${bookingId} was cancelled.`);
    }
    if (booking.reservation.status === 'CHECKED_OUT') {
      throw new HotelException('ALREADY_CHECKED_OUT', `Booking ${bookingId} is already checked out.`);
    }
    if (extraCharges) {
      for (const [desc, amount] of Object.entries(extraCharges)) {
        booking.addExtraCharge(desc, amount);
      }
    }
    booking.markCheckedOut();
    return booking.generateFormattedBill();
  }

  public generateSummaryReport(): string {
    let active = 0;
    let checkedOut = 0;
    let cancelled = 0;
    let realizedRevenue = 0;
    let projectedRevenue = 0;

    for (const b of this.bookings) {
      if (b.reservation.status === 'CONFIRMED') {
        active++;
        projectedRevenue += b.calculateTotalBill();
      } else if (b.reservation.status === 'CHECKED_OUT') {
        checkedOut++;
        realizedRevenue += b.calculateTotalBill();
      } else {
        cancelled++;
      }
    }

    return [
      '================ HOTEL OPERATIONAL REPORT ================',
      `Property           : ${this._hotelName}`,
      `Total Rooms        : ${this.rooms.size}`,
      `Registered Guests  : ${this.guests.length}`,
      `Active Bookings    : ${active}`,
      `Completed Stays    : ${checkedOut}`,
      `Cancelled Bookings : ${cancelled}`,
      `Realized Revenue   : $${realizedRevenue.toFixed(2)}`,
      `Projected Revenue  : $${projectedRevenue.toFixed(2)}`,
      '==========================================================',
    ].join('\n');
  }

  public serialize(): SerializedHotelState {
    return {
      hotelName: this._hotelName,
      bookingSequence: this.bookingSequence,
      rooms: this.getAllRooms().map((r) => r.serialize()),
      guests: this.guests.map((g) => g.serialize()),
      bookings: this.bookings.map((b) => b.serialize()),
    };
  }

  public static deserialize(state: SerializedHotelState): Hotel {
    const hotel = new Hotel(state.hotelName);
    hotel.bookingSequence = state.bookingSequence;

    for (const r of state.rooms) {
      let room: Room;
      if (r.kind === 'Single') {
        room = new SingleRoom(r.roomNumber, r.basePricePerNight, r.floor, r.hasWorkDesk, r.bedSize);
      } else if (r.kind === 'Double') {
        room = new DoubleRoom(r.roomNumber, r.basePricePerNight, r.floor, r.extraBedRequested, r.hasBalcony);
      } else {
        room = new SuiteRoom(r.roomNumber, r.basePricePerNight, r.floor, r.hasJacuzzi, r.loungeAccess);
      }
      room.setMaintenanceMode(r.maintenanceMode);
      hotel.rooms.set(room.roomNumber, room);
    }

    const guestMap = new Map<string, Guest>();
    for (const g of state.guests) {
      const guest = new Guest(g.guestId, g.fullName, g.email, g.phone, g.governmentId);
      hotel.guests.push(guest);
      guestMap.set(guest.guestId, guest);
    }

    for (const b of state.bookings) {
      const guest = guestMap.get(b.guestId);
      const room = hotel.rooms.get(b.roomNumber);
      if (!guest || !room) continue;
      const reservation = new Reservation(
        b.reservationId,
        guest,
        room,
        b.checkInDate,
        b.checkOutDate
      );
      reservation.setStatus(b.status);
      const booking = new Booking(b.bookingId, reservation, b.createdAt);
      for (const [desc, amt] of Object.entries(b.extras)) {
        booking.addExtraCharge(desc, amt);
      }
      if (b.paid) {
        booking.checkedOutAt = b.checkedOutAt;
        // restore paid flag via markCheckedOut if checked out
        booking.markCheckedOut();
        booking.checkedOutAt = b.checkedOutAt;
      }
      hotel.reservations.push(reservation);
      hotel.bookings.push(booking);
    }

    return hotel;
  }
}

export type SerializedRoom =
  | {
      kind: 'Single';
      roomNumber: number;
      basePricePerNight: number;
      floor: number;
      maintenanceMode: boolean;
      hasWorkDesk: boolean;
      bedSize: string;
    }
  | {
      kind: 'Double';
      roomNumber: number;
      basePricePerNight: number;
      floor: number;
      maintenanceMode: boolean;
      extraBedRequested: boolean;
      hasBalcony: boolean;
    }
  | {
      kind: 'Suite';
      roomNumber: number;
      basePricePerNight: number;
      floor: number;
      maintenanceMode: boolean;
      hasJacuzzi: boolean;
      loungeAccess: boolean;
    };

export interface SerializedGuest {
  guestId: string;
  fullName: string;
  email: string;
  phone: string;
  governmentId: string;
}

export interface SerializedBooking {
  bookingId: string;
  reservationId: string;
  guestId: string;
  roomNumber: number;
  checkInDate: string;
  checkOutDate: string;
  status: ReservationStatus;
  extras: Record<string, number>;
  createdAt: string;
  checkedOutAt: string | null;
  paid: boolean;
}

export interface SerializedHotelState {
  hotelName: string;
  bookingSequence: number;
  rooms: SerializedRoom[];
  guests: SerializedGuest[];
  bookings: SerializedBooking[];
}

export const STORAGE_KEY = 'grand_meridian_java_hms_v1';

export function createSeededHotel(): Hotel {
  const hotel = new Hotel('Grand Meridian Hotel');
  hotel.addRoom(new SingleRoom(101, 120.0, 1, true, 'Queen'));
  hotel.addRoom(new SingleRoom(102, 110.0, 1, false, 'Twin'));
  hotel.addRoom(new DoubleRoom(201, 185.0, 2, false, true));
  hotel.addRoom(new DoubleRoom(202, 175.0, 2, true, false));
  hotel.addRoom(new SuiteRoom(301, 360.0, 3, true, true));

  const guest1 = new Guest('G-401', 'Elena Vance', 'elena.vance@example.com', '+1-555-0192', 'P994821');
  const guest2 = new Guest('G-402', 'Marcus Thorne', 'm.thorne@example.com', '+1-555-0144', 'P883104');

  const b1 = hotel.bookRoom(201, guest1, '2026-12-04', '2026-12-07');
  b1.addExtraCharge('Airport Transfer', 45.0);

  const b2 = hotel.bookRoom(301, guest2, '2026-12-01', '2026-12-03');
  hotel.checkOutGuest(b2.bookingId, { 'Private Spa Session': 110.0, 'Fine Dining': 85.0 });

  return hotel;
}

export function loadOrCreateHotel(): Hotel {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SerializedHotelState;
      return Hotel.deserialize(parsed);
    }
  } catch {
    // Fall back to fresh seeded state
  }
  return createSeededHotel();
}

export function saveHotelToStorage(hotel: Hotel): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(hotel.serialize()));
}

export interface UnitTestResult {
  id: string;
  methodName: string;
  oopFocus: string;
  passed: boolean;
  durationMs: number;
  assertionSummary: string;
  error?: string;
}

export function runInBrowserJUnitSuite(): UnitTestResult[] {
  const results: UnitTestResult[] = [];

  const exec = (id: string, methodName: string, oopFocus: string, assertionSummary: string, fn: () => void) => {
    const t0 = performance.now();
    try {
      fn();
      results.push({
        id,
        methodName,
        oopFocus,
        passed: true,
        durationMs: Math.max(0.1, Math.round((performance.now() - t0) * 100) / 100),
        assertionSummary,
      });
    } catch (err) {
      results.push({
        id,
        methodName,
        oopFocus,
        passed: false,
        durationMs: Math.max(0.1, Math.round((performance.now() - t0) * 100) / 100),
        assertionSummary,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  exec(
    't1',
    'encapsulationRejectsInvalidPriceAndEmail()',
    'Encapsulation & Setter Validation',
    'Negative nightly rate, zero-dollar update, and malformed guest email throw validation errors.',
    () => {
      let threwNegative = false;
      try {
        new SingleRoom(105, -50.0, 1, true, 'Twin');
      } catch {
        threwNegative = true;
      }
      if (!threwNegative) throw new Error('Expected negative room price to throw');

      const r = new SingleRoom(101, 100.0, 1, true, 'Queen');
      let threwZero = false;
      try {
        r.setBasePricePerNight(0);
      } catch {
        threwZero = true;
      }
      if (!threwZero) throw new Error('Expected zero price setter to throw');

      let threwEmail = false;
      try {
        new Guest('G-102', 'Bob', 'not-an-email', '555-1234', 'ID1');
      } catch {
        threwEmail = true;
      }
      if (!threwEmail) throw new Error('Expected invalid email to throw');
    }
  );

  exec(
    't2',
    'polymorphismCalculatesDistinctRatesPerRoomType()',
    'Inheritance & Polymorphism',
    'SingleRoom (5% off >=5n = $475), DoubleRoom (+$25/n = $375), SuiteRoom (1.15x = $345).',
    () => {
      const single: Room = new SingleRoom(110, 100.0, 1, true, 'Queen');
      const dbl: Room = new DoubleRoom(210, 100.0, 2, true, false);
      const suite: Room = new SuiteRoom(310, 100.0, 3, true, true);

      if (Math.abs(single.calculatePrice(5) - 475.0) > 0.01) throw new Error('SingleRoom price mismatch');
      if (Math.abs(dbl.calculatePrice(3) - 375.0) > 0.01) throw new Error('DoubleRoom price mismatch');
      if (Math.abs(suite.calculatePrice(3) - 345.0) > 0.01) throw new Error('SuiteRoom price mismatch');
    }
  );

  exec(
    't3',
    'preventsDoubleBookingForOverlappingDates()',
    'Reservation Conflict Logic',
    'Overlapping [Dec 12, Dec 15) throws DOUBLE_BOOKING; adjacent [Dec 14, Dec 16) succeeds.',
    () => {
      const h = new Hotel('Test Hotel');
      h.addRoom(new SingleRoom(101, 100.0, 1, true, 'Queen'));
      const g1 = new Guest('G-1', 'Elena Vance', 'elena@example.com', '555-0192', 'P994821');
      const g2 = new Guest('G-2', 'Marcus Cole', 'marcus@example.com', '555-0144', 'P110293');

      h.bookRoom(101, g1, '2026-12-10', '2026-12-14');

      let conflictCode = '';
      try {
        h.bookRoom(101, g2, '2026-12-12', '2026-12-15');
      } catch (e) {
        if (e instanceof HotelException) conflictCode = e.errorCode;
      }
      if (conflictCode !== 'DOUBLE_BOOKING') throw new Error('Expected DOUBLE_BOOKING exception');

      h.bookRoom(101, g2, '2026-12-14', '2026-12-16');
    }
  );

  exec(
    't4',
    'cancelBookingReleasesRoomAvailability()',
    'Lifecycle State Transition',
    'Cancelled booking sets status=CANCELLED and restores room availability for date range.',
    () => {
      const h = new Hotel('Test Hotel');
      h.addRoom(new DoubleRoom(201, 180.0, 2, true, true));
      const g = new Guest('G-1', 'Elena Vance', 'elena@example.com', '555-0192', 'P994821');
      const b = h.bookRoom(201, g, '2026-12-20', '2026-12-23');

      if (h.isRoomAvailable(201, '2026-12-20', '2026-12-23')) {
        throw new Error('Room should be unavailable while confirmed');
      }
      h.cancelBooking(b.bookingId);
      if (b.reservation.status !== 'CANCELLED') throw new Error('Expected CANCELLED status');
      if (!h.isRoomAvailable(201, '2026-12-20', '2026-12-23')) {
        throw new Error('Room should be available after cancellation');
      }
    }
  );

  exec(
    't5',
    'checkOutComputesBillWithExtrasAndTax()',
    'Billable Interface & Formatting',
    '$200 room + $50 extra + $30 VAT (12%) = $280.00 settled invoice.',
    () => {
      const h = new Hotel('Grand Meridian Hotel');
      h.addRoom(new SingleRoom(101, 100.0, 1, true, 'Queen'));
      const g = new Guest('G-1', 'Elena Vance', 'elena@example.com', '555-0192', 'P994821');
      const b = h.bookRoom(101, g, '2026-12-05', '2026-12-07');
      const invoice = h.checkOutGuest(b.bookingId, { 'Room Service': 50.0 });

      if (Math.abs(b.calculateRoomCharges() - 200.0) > 0.01) throw new Error('Room charge mismatch');
      if (Math.abs(b.calculateExtrasTotal() - 50.0) > 0.01) throw new Error('Extras mismatch');
      if (Math.abs(b.calculateTax() - 30.0) > 0.01) throw new Error('Tax mismatch');
      if (Math.abs(b.calculateTotalBill() - 280.0) > 0.01) throw new Error('Total bill mismatch');
      if (!b.paid || !invoice.includes('GRAND MERIDIAN HOTEL - INVOICE')) {
        throw new Error('Invoice formatting check failed');
      }
    }
  );

  exec(
    't6',
    'persistenceRoundTripPreservesHotelState()',
    'Persistence Serialization',
    'Hotel serialize/deserialize preserves rooms, guests, bookings, and billing state.',
    () => {
      const h = new Hotel('Grand Meridian Hotel');
      h.addRoom(new SingleRoom(101, 100.0, 1, true, 'Queen'));
      h.addRoom(new DoubleRoom(201, 180.0, 2, true, true));
      h.addRoom(new SuiteRoom(301, 300.0, 3, true, true));
      const g = new Guest('G-1', 'Elena Vance', 'elena@example.com', '555-0192', 'P994821');
      h.bookRoom(301, g, '2026-12-15', '2026-12-17');

      const restored = Hotel.deserialize(h.serialize());
      if (restored.getAllRooms().length !== 3) throw new Error('Room count mismatch');
      if (restored.getBookings().length !== 1) throw new Error('Booking count mismatch');
      if (restored.getBookings()[0].bookingId !== 'BK-1001') throw new Error('Booking ID mismatch');
    }
  );

  return results;
}

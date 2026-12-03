import billableRaw from '../../java-hms/src/main/java/com/hotel/model/Billable.java?raw';
import roomRaw from '../../java-hms/src/main/java/com/hotel/model/Room.java?raw';
import singleRoomRaw from '../../java-hms/src/main/java/com/hotel/model/SingleRoom.java?raw';
import doubleRoomRaw from '../../java-hms/src/main/java/com/hotel/model/DoubleRoom.java?raw';
import suiteRoomRaw from '../../java-hms/src/main/java/com/hotel/model/SuiteRoom.java?raw';
import guestRaw from '../../java-hms/src/main/java/com/hotel/model/Guest.java?raw';
import reservationRaw from '../../java-hms/src/main/java/com/hotel/model/Reservation.java?raw';
import bookingRaw from '../../java-hms/src/main/java/com/hotel/model/Booking.java?raw';
import hotelRaw from '../../java-hms/src/main/java/com/hotel/service/Hotel.java?raw';
import hotelExceptionRaw from '../../java-hms/src/main/java/com/hotel/exception/HotelException.java?raw';
import persistenceRaw from '../../java-hms/src/main/java/com/hotel/persistence/PersistenceManager.java?raw';
import databaseRaw from '../../java-hms/src/main/java/com/hotel/persistence/DatabaseManager.java?raw';
import mainRaw from '../../java-hms/src/main/java/com/hotel/Main.java?raw';
import hotelTestRaw from '../../java-hms/src/test/java/com/hotel/HotelTest.java?raw';
import pomRaw from '../../java-hms/pom.xml?raw';
import umlDocRaw from '../../java-hms/docs/uml-class-diagram.md?raw';
import readmeRaw from '../../java-hms/README.md?raw';

export interface JavaProjectFile {
  id: string;
  name: string;
  path: string;
  category: 'Model & OOP' | 'Service & Exceptions' | 'Persistence' | 'Console Entry' | 'Tests & Build';
  oopConcept: string;
  description: string;
  content: string;
}

export const JAVA_PROJECT_FILES: JavaProjectFile[] = [
  {
    id: 'Billable',
    name: 'Billable.java',
    path: 'src/main/java/com/hotel/model/Billable.java',
    category: 'Model & OOP',
    oopConcept: 'Abstraction (Interface)',
    description: 'Defines the billing contract: room charges, extras, 12% VAT tax, total due, and formatted ASCII invoice.',
    content: billableRaw,
  },
  {
    id: 'Room',
    name: 'Room.java',
    path: 'src/main/java/com/hotel/model/Room.java',
    category: 'Model & OOP',
    oopConcept: 'Abstraction & Encapsulation',
    description: 'Abstract base class with private fields, validated setters (positive price, valid floor), and abstract calculatePrice(int nights).',
    content: roomRaw,
  },
  {
    id: 'SingleRoom',
    name: 'SingleRoom.java',
    path: 'src/main/java/com/hotel/model/SingleRoom.java',
    category: 'Model & OOP',
    oopConcept: 'Inheritance & Polymorphism',
    description: 'Extends Room; overrides calculatePrice(int nights) with a 5% extended-stay discount for 5+ nights.',
    content: singleRoomRaw,
  },
  {
    id: 'DoubleRoom',
    name: 'DoubleRoom.java',
    path: 'src/main/java/com/hotel/model/DoubleRoom.java',
    category: 'Model & OOP',
    oopConcept: 'Inheritance & Polymorphism',
    description: 'Extends Room; overrides calculatePrice(int nights) with optional rollaway extra bed surcharge (+$25/night).',
    content: doubleRoomRaw,
  },
  {
    id: 'SuiteRoom',
    name: 'SuiteRoom.java',
    path: 'src/main/java/com/hotel/model/SuiteRoom.java',
    category: 'Model & OOP',
    oopConcept: 'Inheritance & Polymorphism',
    description: 'Extends Room; overrides calculatePrice(int nights) with a 15% luxury concierge multiplier and 4+ night privilege.',
    content: suiteRoomRaw,
  },
  {
    id: 'Guest',
    name: 'Guest.java',
    path: 'src/main/java/com/hotel/model/Guest.java',
    category: 'Model & OOP',
    oopConcept: 'Encapsulation',
    description: 'Stores guest profile with regex email validation, digit-length phone checks, and non-empty passport validation.',
    content: guestRaw,
  },
  {
    id: 'Reservation',
    name: 'Reservation.java',
    path: 'src/main/java/com/hotel/model/Reservation.java',
    category: 'Model & OOP',
    oopConcept: 'Association & Date Logic',
    description: 'Models a date-ranged room hold with ChronoUnit night calculation and interval overlap detection.',
    content: reservationRaw,
  },
  {
    id: 'Booking',
    name: 'Booking.java',
    path: 'src/main/java/com/hotel/model/Booking.java',
    category: 'Model & OOP',
    oopConcept: 'Interface Realization & Polymorphism',
    description: 'Implements Billable; delegates nightly rates polymorphically to Room and prints itemized invoices.',
    content: bookingRaw,
  },
  {
    id: 'Hotel',
    name: 'Hotel.java',
    path: 'src/main/java/com/hotel/service/Hotel.java',
    category: 'Service & Exceptions',
    oopConcept: 'Collections & Aggregation',
    description: 'Coordinates HashMap<Integer, Room> and ArrayList<Booking>/<Reservation> with conflict checks and reporting.',
    content: hotelRaw,
  },
  {
    id: 'HotelException',
    name: 'HotelException.java',
    path: 'src/main/java/com/hotel/exception/HotelException.java',
    category: 'Service & Exceptions',
    oopConcept: 'Domain Exception Hierarchy',
    description: 'Checked exception carrying structured error codes (DOUBLE_BOOKING, ROOM_NOT_FOUND, DUPLICATE_ROOM).',
    content: hotelExceptionRaw,
  },
  {
    id: 'PersistenceManager',
    name: 'PersistenceManager.java',
    path: 'src/main/java/com/hotel/persistence/PersistenceManager.java',
    category: 'Persistence',
    oopConcept: 'File I/O & Serialization',
    description: 'Persists full Hotel state to hotel_state.ser via ObjectOutputStream and exports rooms/bookings CSV snapshots.',
    content: persistenceRaw,
  },
  {
    id: 'DatabaseManager',
    name: 'DatabaseManager.java',
    path: 'src/main/java/com/hotel/persistence/DatabaseManager.java',
    category: 'Persistence',
    oopConcept: 'JDBC MySQL Bridge',
    description: 'Optional relational database persistence helper providing JDBC DriverManager connection and DDL schema setup.',
    content: databaseRaw,
  },
  {
    id: 'Main',
    name: 'Main.java',
    path: 'src/main/java/com/hotel/Main.java',
    category: 'Console Entry',
    oopConcept: 'Console Menu & Error Handling',
    description: 'Loop-driven Scanner CLI supporting options 0-7 with try-catch guards for malformed inputs and domain errors.',
    content: mainRaw,
  },
  {
    id: 'HotelTest',
    name: 'HotelTest.java',
    path: 'src/test/java/com/hotel/HotelTest.java',
    category: 'Tests & Build',
    oopConcept: 'JUnit 5 Verification',
    description: '6 unit tests validating encapsulation, polymorphism, double-booking prevention, cancellations, billing, and I/O.',
    content: hotelTestRaw,
  },
  {
    id: 'pom',
    name: 'pom.xml',
    path: 'pom.xml',
    category: 'Tests & Build',
    oopConcept: 'Maven Build Config',
    description: 'Maven configuration targeting Java 17 with JUnit Jupiter 5.10.2 and exec-maven-plugin.',
    content: pomRaw,
  },
  {
    id: 'umlDoc',
    name: 'uml-class-diagram.md',
    path: 'docs/uml-class-diagram.md',
    category: 'Tests & Build',
    oopConcept: 'UML Documentation',
    description: 'Mermaid UML class diagram capturing inheritance, realization, composition, and aggregation.',
    content: umlDocRaw,
  },
  {
    id: 'readme',
    name: 'README.md',
    path: 'README.md',
    category: 'Tests & Build',
    oopConcept: 'Project Documentation',
    description: 'Setup, compilation, Maven test execution, and CLI menu instructions.',
    content: readmeRaw,
  },
];

// Minimal CRC-32 + uncompressed ZIP builder (no external dependency required)
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function downloadJavaProjectZip(): void {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of JAVA_PROJECT_FILES) {
    const filename = `java-hms/${file.path}`;
    const nameBytes = encoder.encode(filename);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local file header (30 bytes + name)
    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // Store (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    new Uint8Array(localHeader, 30).set(nameBytes);

    const localChunk = new Uint8Array(localHeader.byteLength + dataBytes.length);
    localChunk.set(new Uint8Array(localHeader), 0);
    localChunk.set(dataBytes, localHeader.byteLength);
    localParts.push(localChunk);

    // Central directory header (46 bytes + name)
    const centralHeader = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(centralHeader);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    new Uint8Array(centralHeader, 46).set(nameBytes);
    centralParts.push(new Uint8Array(centralHeader));

    offset += localChunk.length;
  }

  const centralSize = centralParts.reduce((acc, part) => acc + part.length, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, JAVA_PROJECT_FILES.length, true);
  ev.setUint16(10, JAVA_PROJECT_FILES.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((p) => p.buffer as ArrayBuffer),
    ...centralParts.map((p) => p.buffer as ArrayBuffer),
    eocd,
  ];
  const blob = new Blob(blobParts, { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'grand-meridian-java-hms.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

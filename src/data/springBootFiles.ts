import pomRaw from '../../spring-boot-hms/pom.xml?raw';
import appPropsRaw from '../../spring-boot-hms/src/main/resources/application.properties?raw';
import schemaSqlRaw from '../../spring-boot-hms/src/main/resources/sql/schema.sql?raw';
import dataSqlRaw from '../../spring-boot-hms/src/main/resources/sql/data.sql?raw';
import appMainRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/AureliaHmsApplication.java?raw';
import billableRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/model/Billable.java?raw';
import personRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/model/Person.java?raw';
import userRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/model/User.java?raw';
import locationRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/model/Location.java?raw';
import hotelRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/model/Hotel.java?raw';
import roomRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/model/Room.java?raw';
import bookingRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/model/Booking.java?raw';
import paymentRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/model/Payment.java?raw';
import reviewRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/model/Review.java?raw';
import userRepoRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/repository/UserRepository.java?raw';
import hotelRepoRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/repository/HotelRepository.java?raw';
import roomRepoRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/repository/RoomRepository.java?raw';
import bookingRepoRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/repository/BookingRepository.java?raw';
import paymentRepoRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/repository/PaymentRepository.java?raw';
import reviewRepoRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/repository/ReviewRepository.java?raw';
import securityRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/security/SecurityConfig.java?raw';
import hotelServiceRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/service/HotelService.java?raw';
import bookingServiceRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/service/BookingService.java?raw';
import userServiceRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/service/UserService.java?raw';
import homeCtrlRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/controller/HomeController.java?raw';
import authCtrlRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/controller/AuthController.java?raw';
import custCtrlRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/controller/CustomerBookingController.java?raw';
import adminCtrlRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/controller/AdminController.java?raw';
import apiCtrlRaw from '../../spring-boot-hms/src/main/java/com/aurelia/hms/controller/HotelApiController.java?raw';
import tplIndexRaw from '../../spring-boot-hms/src/main/resources/templates/index.html?raw';
import tplLoginRaw from '../../spring-boot-hms/src/main/resources/templates/login.html?raw';
import tplStatusRaw from '../../spring-boot-hms/src/main/resources/templates/booking-status.html?raw';
import tplAdminRaw from '../../spring-boot-hms/src/main/resources/templates/admin-dashboard.html?raw';
import testBookingRaw from '../../spring-boot-hms/src/test/java/com/aurelia/hms/BookingServiceTest.java?raw';
import readmeRaw from '../../spring-boot-hms/README.md?raw';

export interface SpringBootFileEntry {
  id: string;
  name: string;
  path: string;
  layer: 'Build & Config' | 'MySQL Scripts' | 'Model (Entities)' | 'Repository (JPA)' | 'Service & Security' | 'Controllers (MVC/REST)' | 'Templates (Bootstrap)' | 'Tests & Docs';
  content: string;
}

export const SPRING_BOOT_FILES: SpringBootFileEntry[] = [
  { id: 'pom', name: 'pom.xml', path: 'pom.xml', layer: 'Build & Config', content: pomRaw },
  { id: 'appProps', name: 'application.properties', path: 'src/main/resources/application.properties', layer: 'Build & Config', content: appPropsRaw },
  { id: 'appMain', name: 'AureliaHmsApplication.java', path: 'src/main/java/com/aurelia/hms/AureliaHmsApplication.java', layer: 'Build & Config', content: appMainRaw },
  { id: 'schemaSql', name: 'schema.sql', path: 'src/main/resources/sql/schema.sql', layer: 'MySQL Scripts', content: schemaSqlRaw },
  { id: 'dataSql', name: 'data.sql', path: 'src/main/resources/sql/data.sql', layer: 'MySQL Scripts', content: dataSqlRaw },
  { id: 'Billable', name: 'Billable.java', path: 'src/main/java/com/aurelia/hms/model/Billable.java', layer: 'Model (Entities)', content: billableRaw },
  { id: 'Person', name: 'Person.java', path: 'src/main/java/com/aurelia/hms/model/Person.java', layer: 'Model (Entities)', content: personRaw },
  { id: 'User', name: 'User.java', path: 'src/main/java/com/aurelia/hms/model/User.java', layer: 'Model (Entities)', content: userRaw },
  { id: 'Location', name: 'Location.java', path: 'src/main/java/com/aurelia/hms/model/Location.java', layer: 'Model (Entities)', content: locationRaw },
  { id: 'Hotel', name: 'Hotel.java', path: 'src/main/java/com/aurelia/hms/model/Hotel.java', layer: 'Model (Entities)', content: hotelRaw },
  { id: 'Room', name: 'Room.java', path: 'src/main/java/com/aurelia/hms/model/Room.java', layer: 'Model (Entities)', content: roomRaw },
  { id: 'Booking', name: 'Booking.java', path: 'src/main/java/com/aurelia/hms/model/Booking.java', layer: 'Model (Entities)', content: bookingRaw },
  { id: 'Payment', name: 'Payment.java', path: 'src/main/java/com/aurelia/hms/model/Payment.java', layer: 'Model (Entities)', content: paymentRaw },
  { id: 'Review', name: 'Review.java', path: 'src/main/java/com/aurelia/hms/model/Review.java', layer: 'Model (Entities)', content: reviewRaw },
  { id: 'UserRepository', name: 'UserRepository.java', path: 'src/main/java/com/aurelia/hms/repository/UserRepository.java', layer: 'Repository (JPA)', content: userRepoRaw },
  { id: 'HotelRepository', name: 'HotelRepository.java', path: 'src/main/java/com/aurelia/hms/repository/HotelRepository.java', layer: 'Repository (JPA)', content: hotelRepoRaw },
  { id: 'RoomRepository', name: 'RoomRepository.java', path: 'src/main/java/com/aurelia/hms/repository/RoomRepository.java', layer: 'Repository (JPA)', content: roomRepoRaw },
  { id: 'BookingRepository', name: 'BookingRepository.java', path: 'src/main/java/com/aurelia/hms/repository/BookingRepository.java', layer: 'Repository (JPA)', content: bookingRepoRaw },
  { id: 'PaymentRepository', name: 'PaymentRepository.java', path: 'src/main/java/com/aurelia/hms/repository/PaymentRepository.java', layer: 'Repository (JPA)', content: paymentRepoRaw },
  { id: 'ReviewRepository', name: 'ReviewRepository.java', path: 'src/main/java/com/aurelia/hms/repository/ReviewRepository.java', layer: 'Repository (JPA)', content: reviewRepoRaw },
  { id: 'SecurityConfig', name: 'SecurityConfig.java', path: 'src/main/java/com/aurelia/hms/security/SecurityConfig.java', layer: 'Service & Security', content: securityRaw },
  { id: 'HotelService', name: 'HotelService.java', path: 'src/main/java/com/aurelia/hms/service/HotelService.java', layer: 'Service & Security', content: hotelServiceRaw },
  { id: 'BookingService', name: 'BookingService.java', path: 'src/main/java/com/aurelia/hms/service/BookingService.java', layer: 'Service & Security', content: bookingServiceRaw },
  { id: 'UserService', name: 'UserService.java', path: 'src/main/java/com/aurelia/hms/service/UserService.java', layer: 'Service & Security', content: userServiceRaw },
  { id: 'HomeController', name: 'HomeController.java', path: 'src/main/java/com/aurelia/hms/controller/HomeController.java', layer: 'Controllers (MVC/REST)', content: homeCtrlRaw },
  { id: 'AuthController', name: 'AuthController.java', path: 'src/main/java/com/aurelia/hms/controller/AuthController.java', layer: 'Controllers (MVC/REST)', content: authCtrlRaw },
  { id: 'CustomerBookingController', name: 'CustomerBookingController.java', path: 'src/main/java/com/aurelia/hms/controller/CustomerBookingController.java', layer: 'Controllers (MVC/REST)', content: custCtrlRaw },
  { id: 'AdminController', name: 'AdminController.java', path: 'src/main/java/com/aurelia/hms/controller/AdminController.java', layer: 'Controllers (MVC/REST)', content: adminCtrlRaw },
  { id: 'HotelApiController', name: 'HotelApiController.java', path: 'src/main/java/com/aurelia/hms/controller/HotelApiController.java', layer: 'Controllers (MVC/REST)', content: apiCtrlRaw },
  { id: 'tplIndex', name: 'index.html', path: 'src/main/resources/templates/index.html', layer: 'Templates (Bootstrap)', content: tplIndexRaw },
  { id: 'tplLogin', name: 'login.html', path: 'src/main/resources/templates/login.html', layer: 'Templates (Bootstrap)', content: tplLoginRaw },
  { id: 'tplStatus', name: 'booking-status.html', path: 'src/main/resources/templates/booking-status.html', layer: 'Templates (Bootstrap)', content: tplStatusRaw },
  { id: 'tplAdmin', name: 'admin-dashboard.html', path: 'src/main/resources/templates/admin-dashboard.html', layer: 'Templates (Bootstrap)', content: tplAdminRaw },
  { id: 'BookingServiceTest', name: 'BookingServiceTest.java', path: 'src/test/java/com/aurelia/hms/BookingServiceTest.java', layer: 'Tests & Docs', content: testBookingRaw },
  { id: 'README', name: 'README.md', path: 'README.md', layer: 'Tests & Docs', content: readmeRaw },
];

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

export function downloadSpringBootZip(): void {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of SPRING_BOOT_FILES) {
    const filename = `spring-boot-hms/${file.path}`;
    const nameBytes = encoder.encode(filename);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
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
  ev.setUint16(8, SPRING_BOOT_FILES.length, true);
  ev.setUint16(10, SPRING_BOOT_FILES.length, true);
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
  anchor.download = 'aurelia-grand-spring-boot-hms.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

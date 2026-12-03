USE aurelia_hms;

INSERT INTO hotels (hotel_id, name, description, address, city, country, latitude, longitude, nearby_landmarks, rating, facilities, primary_image, data_source)
VALUES
(1, 'Aurelia Grand Downtown', 'Flagship neoclassical limestone property overlooking Bryant Square with private courtyard dining, thermal spa, and executive concierge.', '420 Meridian Avenue', 'New York', 'USA', 40.7536000, -73.9832000, 'Bryant Park (0.2 km), Grand Central Terminal (0.5 km), Fifth Avenue Galleries (0.4 km)', 4.92, 'Thermal Spa, Rooftop Conservatory, 24h Concierge, Valet Parking, Fine Dining, High-Speed Fiber', '/images/hero-aurelia.jpg', 'DEMO_CATALOG'),
(2, 'Solaris Bay Coastal House', 'Sunlit Mediterranean travertine sanctuary perched above Amalfi harbor with salt-water infinity terrace and boat charters.', '18 Via Marina Grande', 'Amalfi', 'Italy', 40.6333000, 14.6029000, 'Amalfi Cathedral (0.4 km), Marina Grande Pier (0.2 km), Ravello Gardens (4.8 km)', 4.88, 'Private Beach Club, Infinity Pool, Terrace Bistro, Spa Cabanas, Airport Chauffeur', '/images/solaris-bay.jpg', 'DEMO_CATALOG'),
(3, 'Alpine Crest Sanctuary', 'Timber-and-glass mountain retreat surrounded by Dolomite pine ridges featuring wood-fired hearth lounges and ski-in valet.', '77 Passo Gardena', 'Ortisei', 'Italy', 46.5748000, 11.6719000, 'Seceda Cableway (0.6 km), Val Gardena Trails (0.3 km), Alpine Wellness Center (0.1 km)', 4.95, 'Ski-In Valet, Cedar Sauna, Hearth Lounge, Heated Indoor Pool, Mountain Guides', '/images/alpine-crest.jpg', 'DEMO_CATALOG');

INSERT INTO rooms (hotel_id, room_number, room_type, price_per_night, capacity, available, facilities, image_url)
VALUES
(1, '101', 'Single', 185.00, 1, TRUE, 'Queen Italian linen bed, walnut writing desk, rain shower, Nespresso bar', '/images/room-king.jpg'),
(1, '204', 'Double', 275.00, 2, TRUE, 'King bed or twin configuration, courtyard balcony, marble soaking tub', '/images/room-king.jpg'),
(1, '401', 'Suite', 540.00, 4, TRUE, 'Panoramic skyline parlor, private bar, butler pantry, lounge access', '/images/room-suite.jpg'),
(2, '108', 'Single', 210.00, 1, TRUE, 'Sea-breeze Juliet balcony, artisanal ceramics, espresso station', '/images/room-king.jpg'),
(2, '212', 'Double', 320.00, 2, TRUE, 'Coastal terrace, travertine bath, complimentary harbor breakfast', '/images/room-king.jpg'),
(2, '305', 'Suite', 610.00, 4, TRUE, 'Wraparound Amalfi sea terrace, plunge tub, private sunset dining', '/images/room-suite.jpg'),
(3, '102', 'Single', 225.00, 1, TRUE, 'Heated oak floors, alpine view window seat, boot warmer', '/images/room-king.jpg'),
(3, '206', 'Double', 340.00, 3, TRUE, 'Cedar fireplace, balcony facing Dolomite ridge, spa access', '/images/room-king.jpg'),
(3, '501', 'Suite', 690.00, 4, TRUE, 'Two-story glass loft, private sauna, dedicated ski concierge', '/images/room-suite.jpg');

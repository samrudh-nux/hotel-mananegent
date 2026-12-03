import React, { useState } from 'react';
import { Code2 } from 'lucide-react';

interface UmlClassNode {
  id: string;
  stereotype?: string;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pillar: string;
  fields: string[];
  methods: string[];
  summary: string;
  fileId: string;
}

interface UmlEdge {
  from: string;
  to: string;
  kind: 'inheritance' | 'realization' | 'composition' | 'aggregation' | 'association' | 'dependency';
  label: string;
  points: string;
}

const UML_NODES: UmlClassNode[] = [
  {
    id: 'Room',
    stereotype: '<<abstract>>',
    title: 'Room',
    x: 240,
    y: 28,
    w: 250,
    h: 170,
    pillar: 'Abstraction & Encapsulation',
    fields: [
      '- roomNumber: int',
      '- basePricePerNight: double',
      '- floor: int',
      '- maxOccupancy: int',
      '- maintenanceMode: boolean',
    ],
    methods: [
      '+ setBasePricePerNight(double): void',
      '# validateNights(int): void',
      '+ calculatePrice(int): double*',
      '+ getRoomType(): String*',
    ],
    summary: 'Abstract parent encapsulating shared room state and validation; enforces polymorphic pricing in subclasses.',
    fileId: 'Room',
  },
  {
    id: 'SingleRoom',
    title: 'SingleRoom',
    x: 24,
    y: 258,
    w: 208,
    h: 112,
    pillar: 'Inheritance & Polymorphism',
    fields: ['- hasWorkDesk: boolean', '- bedSize: String'],
    methods: ['+ calculatePrice(int): double', '+ getRoomType(): String'],
    summary: 'Applies a 5% extended-stay discount for 5 or more nights.',
    fileId: 'SingleRoom',
  },
  {
    id: 'DoubleRoom',
    title: 'DoubleRoom',
    x: 256,
    y: 258,
    w: 216,
    h: 112,
    pillar: 'Inheritance & Polymorphism',
    fields: ['- extraBedRequested: boolean', '- hasBalcony: boolean'],
    methods: ['+ calculatePrice(int): double', '+ getRoomType(): String'],
    summary: 'Adds +$25/night rollaway surcharge when extraBedRequested is true.',
    fileId: 'DoubleRoom',
  },
  {
    id: 'SuiteRoom',
    title: 'SuiteRoom',
    x: 496,
    y: 258,
    w: 216,
    h: 112,
    pillar: 'Inheritance & Polymorphism',
    fields: ['- hasJacuzzi: boolean', '- loungeAccess: boolean'],
    methods: ['+ calculatePrice(int): double', '+ getRoomType(): String'],
    summary: 'Applies 1.15x luxury concierge multiplier (and 10% off 4+ nights).',
    fileId: 'SuiteRoom',
  },
  {
    id: 'Billable',
    stereotype: '<<interface>>',
    title: 'Billable',
    x: 770,
    y: 28,
    w: 235,
    h: 145,
    pillar: 'Abstraction (Interface)',
    fields: ['+ TAX_RATE: double = 0.12'],
    methods: [
      '+ calculateRoomCharges(): double',
      '+ calculateExtrasTotal(): double',
      '+ calculateTax(): double',
      '+ calculateTotalBill(): double',
      '+ generateFormattedBill(): String',
    ],
    summary: 'Contract separating billing calculation and receipt formatting from concrete reservation storage.',
    fileId: 'Billable',
  },
  {
    id: 'Booking',
    title: 'Booking',
    x: 770,
    y: 230,
    w: 235,
    h: 148,
    pillar: 'Interface Realization',
    fields: ['- bookingId: String', '- reservation: Reservation', '- extras: Map<String, Double>', '- paid: boolean'],
    methods: [
      '+ addExtraCharge(String, double): void',
      '+ markCheckedOut(): void',
      '+ generateFormattedBill(): String',
    ],
    summary: 'Implements Billable and delegates room pricing polymorphically to Room#calculatePrice(int).',
    fileId: 'Booking',
  },
  {
    id: 'Reservation',
    title: 'Reservation',
    x: 460,
    y: 432,
    w: 250,
    h: 142,
    pillar: 'Association & Date Logic',
    fields: [
      '- reservationId: String',
      '- guest: Guest',
      '- room: Room',
      '- checkInDate: LocalDate',
      '- checkOutDate: LocalDate',
      '- status: Status',
    ],
    methods: ['+ getNights(): int', '+ conflictsWith(LocalDate, LocalDate): boolean'],
    summary: 'Encapsulates date-range bounds and interval overlap checks to block double bookings.',
    fileId: 'Reservation',
  },
  {
    id: 'Guest',
    title: 'Guest',
    x: 130,
    y: 444,
    w: 240,
    h: 130,
    pillar: 'Encapsulation',
    fields: [
      '- guestId: String',
      '- fullName: String',
      '- email: String',
      '- phone: String',
      '- governmentId: String',
    ],
    methods: ['+ setEmail(String): void', '+ setPhone(String): void'],
    summary: 'Validates email format, minimum phone digits, and required government ID in setters.',
    fileId: 'Guest',
  },
  {
    id: 'Hotel',
    title: 'Hotel',
    x: 770,
    y: 432,
    w: 235,
    h: 148,
    pillar: 'Aggregation & Service',
    fields: ['- rooms: Map<Integer, Room>', '- guests: List<Guest>', '- bookings: List<Booking>'],
    methods: [
      '+ addRoom(Room): void',
      '+ isRoomAvailable(...): boolean',
      '+ bookRoom(...): Booking',
      '+ checkOutGuest(...): String',
    ],
    summary: 'Core aggregate coordinating HashMap room lookup, conflict validation, and reporting.',
    fileId: 'Hotel',
  },
  {
    id: 'PersistenceManager',
    title: 'PersistenceManager',
    x: 130,
    y: 625,
    w: 250,
    h: 102,
    pillar: 'Persistence (File I/O)',
    fields: ['- dataDirectory: Path'],
    methods: ['+ saveHotel(Hotel, String): void', '+ loadHotel(String): Hotel', '+ exportCsvSnapshot(Hotel): void'],
    summary: 'Serializes the full Hotel object graph (.ser) and writes CSV snapshots.',
    fileId: 'PersistenceManager',
  },
  {
    id: 'HotelException',
    title: 'HotelException',
    x: 460,
    y: 625,
    w: 240,
    h: 92,
    pillar: 'Domain Error Handling',
    fields: ['- errorCode: String'],
    methods: ['+ getErrorCode(): String'],
    summary: 'Checked exception for DOUBLE_BOOKING, ROOM_NOT_FOUND, and DUPLICATE_ROOM.',
    fileId: 'HotelException',
  },
  {
    id: 'Main',
    title: 'Main',
    x: 770,
    y: 625,
    w: 235,
    h: 92,
    pillar: 'Console Loop & Try-Catch',
    fields: ['- DATA_DIR: String', '- STATE_FILE: String'],
    methods: ['+ main(String[]): void$'],
    summary: 'Loop-driven Scanner CLI (options 0–7) catching HotelException and input errors.',
    fileId: 'Main',
  },
];

const UML_EDGES: UmlEdge[] = [
  { from: 'SingleRoom', to: 'Room', kind: 'inheritance', label: 'extends', points: 'M 128 258 L 128 228 L 365 228 L 365 198' },
  { from: 'DoubleRoom', to: 'Room', kind: 'inheritance', label: 'extends', points: 'M 365 258 L 365 198' },
  { from: 'SuiteRoom', to: 'Room', kind: 'inheritance', label: 'extends', points: 'M 604 258 L 604 228 L 365 228 L 365 198' },
  { from: 'Booking', to: 'Billable', kind: 'realization', label: 'implements', points: 'M 888 230 L 888 173' },
  { from: 'Booking', to: 'Reservation', kind: 'composition', label: '1..1', points: 'M 770 326 L 732 326 L 732 490 L 710 490' },
  { from: 'Reservation', to: 'Guest', kind: 'association', label: 'associates', points: 'M 460 508 L 370 508' },
  { from: 'Reservation', to: 'Room', kind: 'association', label: 'reserves', points: 'M 585 432 L 585 396 L 440 396 L 440 198' },
  { from: 'Hotel', to: 'Booking', kind: 'composition', label: '0..*', points: 'M 888 432 L 888 378' },
  { from: 'Hotel', to: 'Room', kind: 'aggregation', label: 'HashMap', points: 'M 770 460 L 748 460 L 748 208 L 490 120' },
  { from: 'Main', to: 'Hotel', kind: 'dependency', label: 'controls', points: 'M 888 625 L 888 580' },
  { from: 'Main', to: 'PersistenceManager', kind: 'dependency', label: 'saves via', points: 'M 770 605 L 380 605 L 380 625' },
  { from: 'Hotel', to: 'HotelException', kind: 'dependency', label: 'throws', points: 'M 770 548 L 730 548 L 730 671 L 700 671' },
];

interface UmlArchitectureViewProps {
  onOpenFile: (fileId: string) => void;
}

export const UmlArchitectureView: React.FC<UmlArchitectureViewProps> = ({ onOpenFile }) => {
  const [selectedId, setSelectedId] = useState<string>('Room');
  const selectedNode = UML_NODES.find((n) => n.id === selectedId) ?? UML_NODES[0];

  const relatedIds = new Set<string>([selectedId]);
  UML_EDGES.forEach((edge) => {
    if (edge.from === selectedId) relatedIds.add(edge.to);
    if (edge.to === selectedId) relatedIds.add(edge.from);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">UML Class Architecture</h2>
          <p className="mt-1 text-sm text-slate-600">
            Click any class or interface to inspect its OOP responsibilities, visibility modifiers, and connected relationships.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span>Solid Triangle: Inheritance</span>
          <span aria-hidden="true">·</span>
          <span>Dashed Triangle: Realization</span>
          <span aria-hidden="true">·</span>
          <span>Diamond: Composition / Aggregation</span>
          <span aria-hidden="true">·</span>
          <span>Dashed Arrow: Dependency</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Interactive UML Diagram */}
        <div className="xl:col-span-8 rounded-xl border border-slate-200 bg-white p-4 overflow-x-auto">
          <svg
            viewBox="0 0 1030 750"
            className="w-full min-w-[780px] h-auto select-none"
            role="img"
            aria-label="UML Class Diagram for Hotel Management System"
          >
            <defs>
              <marker id="inheritArrow" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" orient="auto">
                <path d="M 1 1 L 11 6 L 1 11 Z" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
              </marker>
              <marker id="inheritArrowActive" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" orient="auto">
                <path d="M 1 1 L 11 6 L 1 11 Z" fill="#ffffff" stroke="#2563eb" strokeWidth="1.8" />
              </marker>
              <marker id="openArrow" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8" markerHeight="8" orient="auto">
                <path d="M 2 2 L 10 6 L 2 10" fill="none" stroke="#475569" strokeWidth="1.5" />
              </marker>
              <marker id="openArrowActive" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8" markerHeight="8" orient="auto">
                <path d="M 2 2 L 10 6 L 2 10" fill="none" stroke="#2563eb" strokeWidth="1.8" />
              </marker>
              <marker id="compDiamond" viewBox="0 0 14 10" refX="2" refY="5" markerWidth="11" markerHeight="9" orient="auto">
                <path d="M 1 5 L 7 1 L 13 5 L 7 9 Z" fill="#334155" />
              </marker>
              <marker id="aggDiamond" viewBox="0 0 14 10" refX="2" refY="5" markerWidth="11" markerHeight="9" orient="auto">
                <path d="M 1 5 L 7 1 L 13 5 L 7 9 Z" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
              </marker>
            </defs>

            {/* Relationship Edges */}
            {UML_EDGES.map((edge, idx) => {
              const isRelated = edge.from === selectedId || edge.to === selectedId;
              const isDashed = edge.kind === 'realization' || edge.kind === 'dependency';
              const markerEnd =
                edge.kind === 'inheritance' || edge.kind === 'realization'
                  ? isRelated
                    ? 'url(#inheritArrowActive)'
                    : 'url(#inheritArrow)'
                  : isRelated
                    ? 'url(#openArrowActive)'
                    : 'url(#openArrow)';
              const markerStart =
                edge.kind === 'composition'
                  ? 'url(#compDiamond)'
                  : edge.kind === 'aggregation'
                    ? 'url(#aggDiamond)'
                    : undefined;

              return (
                <path
                  key={idx}
                  d={edge.points}
                  fill="none"
                  stroke={isRelated ? '#2563eb' : '#94a3b8'}
                  strokeWidth={isRelated ? 2 : 1.3}
                  strokeDasharray={isDashed ? '5 4' : undefined}
                  markerEnd={markerEnd}
                  markerStart={markerStart}
                  opacity={isRelated ? 1 : 0.65}
                />
              );
            })}

            {/* Class Nodes */}
            {UML_NODES.map((node) => {
              const isSelected = node.id === selectedId;
              const isRelated = relatedIds.has(node.id);
              const headerHeight = node.stereotype ? 40 : 28;
              const fieldsHeight = Math.max(24, node.fields.length * 14 + 10);

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => setSelectedId(node.id)}
                  className="cursor-pointer"
                  opacity={isRelated ? 1 : 0.45}
                >
                  <rect
                    width={node.w}
                    height={node.h}
                    rx={6}
                    fill={isSelected ? '#eff6ff' : '#ffffff'}
                    stroke={isSelected ? '#2563eb' : isRelated ? '#475569' : '#cbd5e1'}
                    strokeWidth={isSelected ? 2 : 1.2}
                  />
                  {/* Header Compartment */}
                  <rect
                    width={node.w}
                    height={headerHeight}
                    rx={6}
                    fill={
                      node.stereotype === '<<interface>>'
                        ? '#f0fdf4'
                        : node.stereotype === '<<abstract>>'
                          ? '#f8fafc'
                          : '#f1f5f9'
                    }
                  />
                  <line x1={0} y1={headerHeight} x2={node.w} y2={headerHeight} stroke="#cbd5e1" strokeWidth={1} />
                  {node.stereotype && (
                    <text
                      x={node.w / 2}
                      y={14}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontFamily="JetBrains Mono, monospace"
                      fill="#475569"
                    >
                      {node.stereotype}
                    </text>
                  )}
                  <text
                    x={node.w / 2}
                    y={node.stereotype ? 30 : 19}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={700}
                    fontStyle={node.stereotype === '<<abstract>>' ? 'italic' : 'normal'}
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    fill="#0f172a"
                  >
                    {node.title}
                  </text>

                  {/* Fields Compartment */}
                  {node.fields.map((f, i) => (
                    <text
                      key={i}
                      x={10}
                      y={headerHeight + 14 + i * 13}
                      fontSize={9.5}
                      fontFamily="JetBrains Mono, monospace"
                      fill="#334155"
                    >
                      {f}
                    </text>
                  ))}

                  <line
                    x1={0}
                    y1={headerHeight + fieldsHeight}
                    x2={node.w}
                    y2={headerHeight + fieldsHeight}
                    stroke="#e2e8f0"
                    strokeWidth={1}
                  />

                  {/* Methods Compartment */}
                  {node.methods.map((m, i) => (
                    <text
                      key={i}
                      x={10}
                      y={headerHeight + fieldsHeight + 14 + i * 13}
                      fontSize={9.5}
                      fontFamily="JetBrains Mono, monospace"
                      fill="#1e293b"
                    >
                      {m}
                    </text>
                  ))}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Class Inspector */}
        <div className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <div className="text-xs font-medium text-blue-700">{selectedNode.pillar}</div>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">
              {selectedNode.stereotype ? `${selectedNode.stereotype} ` : ''}
              {selectedNode.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">{selectedNode.summary}</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-900">Encapsulated Fields</h4>
            <ul className="mt-2 space-y-1 font-mono text-xs text-slate-700">
              {selectedNode.fields.map((f, idx) => (
                <li key={idx}>{f}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-900">Methods & Contracts</h4>
            <ul className="mt-2 space-y-1 font-mono text-xs text-slate-700">
              {selectedNode.methods.map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => onOpenFile(selectedNode.fileId)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
            >
              <Code2 className="h-4 w-4" />
              Open {selectedNode.title}.java Source
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

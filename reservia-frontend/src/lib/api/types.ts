export type Role = "customer" | "organizer" | "admin";

export type EventType = "concert" | "movie" | "bus" | "seminar" | "other";

export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type User = {
  id: number;
  name: string;
  email: string;
  phoneNumber: string | null;
  role: Role;
};

export type UserRow = User & {
  isActive: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
};

export type RequestStatus = "pending" | "approved" | "rejected";

export type OrganizerRequest = {
  id: number;
  organizationName: string;
  phoneNumber: string;
  eventType: EventType;
  description: string;
  status: RequestStatus;
  rejectReason: string | null;
  decidedAt: string | null;
  createdAt: string;
};

export type OrganizerRequestRow = OrganizerRequest & {
  user: Omit<User, "role">;
  decidedBy: { id: number; name: string } | null;
};

export type Place = {
  id: number;
  name: string;
  city: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
};

export type EventBrief = {
  id: number;
  name: string;
  type: EventType;
  posterUrl: string | null;
  startsAt: string;
  endsAt: string;
  postponedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  location: Place;
};

export type EventRow = EventBrief & {
  organizer: { id: number; name: string };
  capacity: number;
  seatsPerRow: number;
  availableSeats: number;
  pricePerTicket: number;
  isAvailable: boolean;
  cancelRequestedAt?: string | null;
  cancelRequestReason?: string | null;
};

export type OwnEvent = EventRow & { ticketsSold: number };

export type EventDetails = EventRow & { description: string | null };

export type SeatAvailability =
  | "Available"
  | "Held by you"
  | "Unavailable"
  | "Blocked";

export type MapSeat = {
  id: number;
  seatNumber: string;
  rowLetter: string;
  columnNumber: number;
  isAccessible: boolean;
  availability: SeatAvailability;
};

export type SeatMap = {
  resource: {
    id: number;
    name: string;
    startsAt: string;
    pricePerTicket: number;
    capacity: number;
    location: string;
  };
  seats: MapSeat[];
};

export type SeatPlace = {
  id: number;
  seatNumber: string;
  rowLetter: string;
  columnNumber: number;
};

export type Hold = {
  id: number;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  bookingId: number | null;
  remainingSeconds: number;
  seat: SeatPlace & { resource: EventBrief };
};

export type BookingStatus =
  | "pending"
  | "review"
  | "confirmed"
  | "cancelled"
  | "expired";

export type PaymentStatus =
  | "pending"
  | "completed"
  | "failed"
  | "rejected"
  | "refund_due"
  | "refunded";

export type PaymentMethod = "card" | "cash" | "mobile" | "bkash" | "sslcommerz";

export type Booking = {
  id: number;
  status: BookingStatus;
  totalAmount: number;
  seatNumbers: string[];
  expiresAt: string | null;
  remainingSeconds: number | null;
  lastPayment: {
    id: number;
    paymentMethod: PaymentMethod;
    status: PaymentStatus;
    note: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
  resource: EventBrief;
};

export type TicketStatus = "issued" | "used" | "cancelled";

export type BookingTicket = {
  id: number;
  ticketNumber: string;
  status: TicketStatus;
  createdAt: string;
  seat: SeatPlace;
};

export type Payment = {
  id: number;
  amount: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  transactionId: string | null;
  senderNumber: string | null;
  note: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PaymentRow = Payment & {
  booking: {
    id: number;
    status: BookingStatus;
    user: { id: number; name: string; email: string };
    resource: { id: number; name: string };
  };
};

export type SmsAnswer =
  | "confirmed"
  | "already_checked"
  | "not_found"
  | "amount_differs"
  | "sender_differs"
  | "not_confirmed"
  | "unreadable";

export type SmsMatches = {
  confirmed: number;
  results: {
    result: SmsAnswer;
    transactionId: string | null;
    amount: number | null;
    paymentId: number | null;
  }[];
};

export type BookingDetails = Booking & {
  resource: EventBrief & { organizer: { id: number; name: string } };
  tickets: BookingTicket[];
  payments: Payment[];
};

export type Ticket = BookingTicket & {
  usedAt: string | null;
  booking: { id: number; status: BookingStatus; resource: EventBrief };
};

export type TicketDetails = Ticket & {
  booking: Ticket["booking"] & { user: { id: number; name: string } };
};

export type PaymentMethods = {
  bkash: {
    enabled: boolean;
    number: string | null;
    action: string;
    reviewHours: number;
  };
  online: { enabled: boolean; isTest: boolean };
};

export type Location = Place & { isActive: boolean };

export type EventBooking = Booking & {
  user: { id: number; name: string; email: string; phoneNumber: string | null };
};

export type TicketKey = {
  ticketNumber: string;
  key: string;
  stepSeconds: number;
  serverTime: number;
};

export type SalesTotals = {
  revenue: number;
  bookings: number;
  tickets: number;
};

export type SalesDay = SalesTotals & { date: string };

export type TypeCount = { type: EventType; tickets: number };

export type BusyHour = { weekday: number; hour: number; bookings: number };

export type PricePoint = {
  id: number;
  name: string;
  type: EventType;
  price: number;
  capacity: number;
  ticketsSold: number;
};

export type EventSales = {
  id: number;
  name: string;
  startsAt: string;
  capacity: number;
  ticketsSold: number;
  revenue: number;
};

export type SalesStats = {
  totals: SalesTotals;
  previousTotals: SalesTotals;
  salesPerDay: SalesDay[];
  ticketsByType: TypeCount[];
  busyHours: BusyHour[];
  priceVsSales: PricePoint[];
};

export type OrganizerStats = SalesStats & {
  liveEvents: number;
  fillRatePercent: number;
  upcomingEvents: EventSales[];
};

export type AdminStats = SalesStats & {
  days: number;
  activeUsers: number;
  blockedIps: number | null;
  newUsersPerDay: { date: string; users: number }[];
  paymentsByStatus: { status: PaymentStatus; count: number; amount: number }[];
  topEvents: EventSales[];
};

export type CustomerStats = {
  upcoming: number;
  confirmed: number;
  pending: number;
  spent: number;
};

export type AuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "CONFIRM"
  | "REJECT"
  | "CANCEL"
  | "REFUND"
  | "CHECK_IN";

export type AuditLog = {
  id: number;
  action: AuditAction;
  entityName: string;
  entityId: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  user: { id: number; name: string; email: string; role: Role } | null;
};

export type IpBlock = {
  ip: string;
  reason: string;
  blockedBy: "auto" | number;
  blockedAt: string;
  expiresAt: string | null;
};

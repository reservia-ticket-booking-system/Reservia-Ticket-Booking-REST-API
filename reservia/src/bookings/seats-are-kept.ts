export const seatsAreKept = (bookingId: string) =>
  `COALESCE((
     SELECT bool_and(h.status = 'active' AND h.expires_at > now())
     FROM seat_holds h WHERE ${bookingId} = h.booking_id
   ), false)`;

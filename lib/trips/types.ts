/** One scheduled return whose repair an earlier return already reported as done. Built by scripts/build_trip_checks.py. */
export interface TripCheck {
  stopId: string;
  originId: string;
  earlierVisitId: string;
  earlierDate: string;
  earlierTechnicianId: string;
  outcome: "resolved";
  invoiceNumber: string | null;
  /** The earlier technician's own words, in French. */
  frenchReport: string;
}

/** A colleague working the same day who has the part this van lacks. Nothing moves by itself: this is only a line to read.
 *  With no colleague, the stop's own part line already says how many wait at the warehouse. */
export interface ColleagueWithPart {
  technicianId: string;
  firstName: string;
  units: number;
  /** "the 11th", or a town. */
  area: string;
}

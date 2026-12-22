import {
  actor,
  RecordingPublisher,
} from "../../../testing/recording-publisher";
import { ApproveLoanUseCase } from "../application/use-cases/approve-loan.use-case";
import { RequestLoanUseCase } from "../application/use-cases/request-loan.use-case";
import { InMemoryLoanRepository } from "./in-memory-loan.repository";

export const TODAY = "2026-12-22";
export const lea = actor("lea");
export const tom = actor("tom");
export const max = actor("max");

/** Lea's drill, without any database: the use cases need none. */
export function lendingWorld() {
  const loans = new InMemoryLoanRepository();
  const events = new RecordingPublisher();
  const clock = { today: () => TODAY };
  const catalog = {
    listedTool: async (id: string) => ({ id, ownerId: lea.id }),
  };
  const request = new RequestLoanUseCase(loans, catalog, clock, events);
  const approve = new ApproveLoanUseCase(loans, clock, events);
  const ask = (who: typeof tom, startDate: string, endDate: string) =>
    request.execute(who, { toolId: "drill", startDate, endDate });
  const status = async (id: string) => (await loans.findById(id))?.status;
  return { loans, events, clock, ask, approve, status };
}

import type { MutationCtx, QueryCtx } from "../convex/_generated/server";
import {
  CatalogFacade,
  ConvexToolBoard,
  ConvexToolCounts,
  ConvexToolReader,
  ConvexToolRepository,
  EditToolUseCase,
  ListToolUseCase,
  RemoveAnyToolUseCase,
  RemoveOwnToolUseCase,
} from "./contexts/catalog";
import {
  ApproveLoanUseCase,
  CancelLoanUseCase,
  ConfirmReturnUseCase,
  ConvexLoanBook,
  ConvexLoanReader,
  ConvexLoanRepository,
  DeclineLoanUseCase,
  LendingFacade,
  LoanCalendar,
  RequestLoanUseCase,
  ToolRemovedHandler,
} from "./contexts/lending";
import {
  ChangeRoleUseCase,
  ConvexMemberDirectory,
  ConvexMemberReader,
  ConvexMemberRepository,
  MembersFacade,
  RegisterMemberUseCase,
  requireMember,
  SetTrustedLenderUseCase,
} from "./contexts/members";
import {
  ClaimOverdueRemindersUseCase,
  ComposeMessageUseCase,
  ConfirmMessageUseCase,
  ConvexDeliveryQueue,
  ConvexLoanActivity,
  ConvexNotificationReader,
  ConvexNotificationRepository,
  LoanEventsHandler,
  RecordAttemptUseCase,
} from "./contexts/notifications";
import { DomainEventBus } from "./shared/application/domain-event-bus";
import type { Actor } from "./shared/domain/actor";
import { assertAdmin } from "./shared/domain/actor";
import { translateErrors } from "./shared/infrastructure/convex-errors";
import { systemClock as clock } from "./shared/infrastructure/system-clock";

// The one place that knows every context: it gives each class what it needs.

function facades(db: QueryCtx["db"]) {
  return {
    members: new MembersFacade(new ConvexMemberReader(db)),
    catalog: new CatalogFacade(new ConvexToolReader(db)),
    lending: new LendingFacade(new ConvexLoanReader(db), clock),
  };
}

/** What a query may use. */
function readSide({ db }: Pick<QueryCtx, "db">) {
  const { members, catalog, lending } = facades(db);
  return {
    directory: new ConvexMemberDirectory(db, new ConvexToolCounts(db)),
    board: new ConvexToolBoard(
      db,
      members,
      new LoanCalendar(new ConvexLoanReader(db)),
    ),
    loanBook: new ConvexLoanBook(
      db,
      catalog,
      members,
      new ConvexLoanActivity(db),
    ),
    composeMessage: new ComposeMessageUseCase(
      new ConvexNotificationReader(db),
      lending,
      catalog,
      members,
    ),
  };
}

/** What a mutation may use. */
function writeSide({ db, scheduler }: Pick<MutationCtx, "db" | "scheduler">) {
  const { members, catalog, lending } = facades(db);
  const people = new ConvexMemberRepository(db);
  const tools = new ConvexToolRepository(db);
  const loans = new ConvexLoanRepository(db);
  const notifications = new ConvexNotificationRepository(db);
  const queue = new ConvexDeliveryQueue(scheduler);

  const events = new DomainEventBus();
  const toolRemoved = new ToolRemovedHandler(loans, events);
  const loanEvents = new LoanEventsHandler(notifications, queue);
  events.subscribe((event) => toolRemoved.handle(event));
  events.subscribe((event) => loanEvents.handle(event));

  return {
    registerMember: new RegisterMemberUseCase(people),
    setTrustedLender: new SetTrustedLenderUseCase(people),
    changeRole: new ChangeRoleUseCase(people),

    listTool: new ListToolUseCase(tools),
    editTool: new EditToolUseCase(tools),
    removeOwnTool: new RemoveOwnToolUseCase(
      tools,
      new LoanCalendar(loans),
      events,
    ),
    removeAnyTool: new RemoveAnyToolUseCase(tools, events),

    requestLoan: new RequestLoanUseCase(loans, catalog, clock, events),
    approveLoan: new ApproveLoanUseCase(loans, clock, events),
    declineLoan: new DeclineLoanUseCase(loans, events),
    cancelLoan: new CancelLoanUseCase(loans, clock, events),
    confirmReturn: new ConfirmReturnUseCase(loans, clock, events),

    recordAttempt: new RecordAttemptUseCase(notifications, queue),
    confirmMessage: new ConfirmMessageUseCase(notifications),
    claimOverdueReminders: new ClaimOverdueRemindersUseCase(
      notifications,
      lending,
      catalog,
      members,
      clock,
    ),
  };
}

type ReadSide = ReturnType<typeof readSide>;
type WriteSide = ReturnType<typeof writeSide>;

async function signedInActor(ctx: Pick<QueryCtx, "auth" | "db">) {
  const { id, role } = await requireMember(ctx);
  return { id, isAdmin: role === "admin" };
}

/** Reads for a visitor, or for the server itself. */
export const readAnonymously = <T>(
  ctx: QueryCtx,
  work: (read: ReadSide) => Promise<T>,
): Promise<T> => translateErrors(() => work(readSide(ctx)));

/** Reads for the person who is signed in. */
export const readAsMember = <T>(
  ctx: QueryCtx,
  work: (read: ReadSide, reader: Actor) => Promise<T>,
): Promise<T> =>
  translateErrors(async () => work(readSide(ctx), await signedInActor(ctx)));

export const readAsAdmin = <T>(
  ctx: QueryCtx,
  work: (read: ReadSide) => Promise<T>,
): Promise<T> =>
  readAsMember(ctx, async (read, reader) => {
    assertAdmin(reader);
    return work(read);
  });

/** Runs a use case for the person who is signed in. */
export const executeAsMember = <T>(
  ctx: MutationCtx,
  work: (write: WriteSide, actor: Actor) => Promise<T>,
): Promise<T> =>
  translateErrors(async () => work(writeSide(ctx), await signedInActor(ctx)));

/** Runs a use case that no person started, or that signs one in. */
export const executeAsServer = <T>(
  ctx: MutationCtx,
  work: (write: WriteSide) => Promise<T>,
): Promise<T> => translateErrors(() => work(writeSide(ctx)));

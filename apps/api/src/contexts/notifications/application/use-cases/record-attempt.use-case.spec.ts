import { expect, test } from "vitest";
import {
  InMemoryDeliveryQueue,
  InMemoryNotificationRepository,
} from "../../testing/in-memory-notification.repository";
import { ConfirmMessageUseCase } from "./confirm-message.use-case";
import { RecordAttemptUseCase } from "./record-attempt.use-case";

async function world() {
  const notifications = new InMemoryNotificationRepository();
  const queue = new InMemoryDeliveryQueue();
  const id = await notifications.add({
    key: "loan1:requested",
    loanId: "loan1",
    recipientId: "lea",
    type: "requested",
  });
  const status = () => notifications.all.get(id)?.status;
  const attempt = new RecordAttemptUseCase(notifications, queue);
  return { notifications, queue, id, status, attempt };
}

test("a refused message is retried after 1, 2, 4 and 8 minutes, then failed @E5.1-5", async () => {
  const { queue, id, status, attempt } = await world();
  for (let i = 0; i < 5; i++) {
    expect(status()).toBe("pending");
    await attempt.execute(id, false);
  }
  expect(queue.delays).toEqual([1, 2, 4, 8]);
  expect(status()).toBe("failed");
});

test("an accepted message waits for n8n, whose “sent” is final @E5.2-3", async () => {
  const { notifications, queue, id, status, attempt } = await world();
  await attempt.execute(id, true);
  expect(status()).toBe("pending");
  const confirm = new ConfirmMessageUseCase(notifications);
  expect(await confirm.execute("loan1:requested", "sent")).toBe(true);
  expect(await confirm.execute("loan1:requested", "failed")).toBe(true);
  expect(status()).toBe("sent");
  expect(queue.delays).toEqual([]);
  expect(await confirm.execute("nope", "sent")).toBe(false);
});

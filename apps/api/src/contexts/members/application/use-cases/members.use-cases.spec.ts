import { expect, test } from "vitest";
import { actor, refusal } from "../../../../testing/recording-publisher";
import { InMemoryMemberRepository } from "../../testing/in-memory-member.repository";
import { ChangeRoleUseCase } from "./change-role.use-case";
import { RegisterMemberUseCase } from "./register-member.use-case";
import { SetTrustedLenderUseCase } from "./set-trusted-lender.use-case";

const lea = { token: "lea", name: "Lea", email: "lea@example.test" };

async function world() {
  const members = new InMemoryMemberRepository();
  const register = new RegisterMemberUseCase(members);
  await register.execute(lea);
  return { members, register };
}

test("a new name is kept, the role and the badge are not touched", async () => {
  const { members, register } = await world();
  await new ChangeRoleUseCase(members).execute(lea.email, "admin");
  await register.execute({ ...lea, name: "Léa" });
  expect(await members.findById("lea")).toMatchObject({
    name: "Léa",
    role: "admin",
  });
});

test("an account needs an email", async () => {
  const { members, register } = await world();
  await expect(
    register.execute({ token: "tom", name: "Tom" }),
  ).rejects.toMatchObject(refusal("INVALID"));
  expect(await members.findById("tom")).toBeNull();
});

test("only an admin can vouch for a lender", async () => {
  const { members } = await world();
  const vouch = new SetTrustedLenderUseCase(members);
  const trusted = async () => (await members.findById("lea"))?.isTrustedLender;
  await expect(vouch.execute(actor("lea"), "lea", true)).rejects.toMatchObject(
    refusal("FORBIDDEN"),
  );
  expect(await trusted()).toBe(false);
  await vouch.execute(actor("ada", true), "lea", true);
  expect(await trusted()).toBe(true);
});

test("a role goes to exactly one person", async () => {
  const { members, register } = await world();
  await register.execute({ ...lea, token: "lea2" });
  const change = new ChangeRoleUseCase(members);
  for (const email of [lea.email, "nobody@example.test"]) {
    await expect(change.execute(email, "admin")).rejects.toMatchObject(
      refusal("NOT_FOUND"),
    );
  }
});

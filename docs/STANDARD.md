# The Afterbuild ownership standard (draft v0.1, December 2026)

A community owns an AI-built tool when it could remove the person who built it tomorrow and keep the tool running for its users. In practice, that means all nine of these are true.

1. **Web address.** The domain sits in an account the community controls, and at least two stewards can sign in to it.
2. **Hosting.** The hosting account is in the community's name, or has at least two community owners.
3. **Billing.** The bills that keep the tool alive are paid from an account the community controls.
4. **Admin access.** At least two community stewards have full admin access, so no single person can lock the others out.
5. **Builder access.** After handover, the builder no longer has admin access, or has a helper role the stewards control.
6. **Passwords and keys.** Every password and key the builder knew has been changed, and the old ones no longer work.
7. **Backups.** A community member has backed up the data and restored it successfully at least once.
8. **Code.** A copy of the code is saved in an account the community owns.
9. **Agreement.** A short written agreement names who holds the tool, who maintains it, and how a steward is replaced.

On top of these, the code that people download must contain no private keys.

## The Lockout Test

The standard is proven, not claimed. Two stewards, without the builder's help:

1. Sign in to the domain, hosting and billing accounts.
2. Change every password and key the builder knew.
3. Remove the builder's access, or turn it into a helper role they control.
4. Restore yesterday's backup to a copy of the app.
5. Confirm the app still works for its users, at the same address.

A tool passes when all five are done.

## Governance notes

- Two-of-three steward control is a decision rule, not proof of democratic legitimacy. Each community decides how stewards are chosen and replaced, and writes it into its agreement.
- A drift check should flag any single point of control, whether it's the original builder, VibeCode Africa, a vendor or a community official.
- Ownership is not self-operation. A community can own its accounts and still pay a trained steward to maintain the tool, and replace that steward.

This draft is open for comment. It's licensed under the Mozilla Public License 2.0.

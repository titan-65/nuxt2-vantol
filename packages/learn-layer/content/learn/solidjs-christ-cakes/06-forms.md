---
title: "Step 6: Forms, Derived Validation, and the Order Flow"
description: "Turn the cart into a real checkout: one signal per field, a memo for errors, an async submit boundary, and a confirmation state that does not need a second page."
series: "solidjs-christ-cakes"
order: 6
feature: "Forms & async submit"
releaseDate: 2026-11-28
difficulty: "Beginner"
estMinutes: 20
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

The checkout is where a bakery site stops being a brochure. It is also where most form tutorials reach for a form library before they have written a single validation rule.

Solid does not need one for this form. The fields are signals. The errors are a memo. The submit is an async event handler. That is enough.

## One signal per field

```tsx [apps/christ-cakes/src/pages/Checkout.tsx]
const [name, setName] = createSignal("");
const [email, setEmail] = createSignal("");
const [phone, setPhone] = createSignal("");
const [pickupDate, setPickupDate] = createSignal("");
const [notes, setNotes] = createSignal("");
const [submitted, setSubmitted] = createSignal(false);
```

Each input reads its signal and writes on `onInput`:

```tsx
<input
  type="email"
  name="email"
  value={email()}
  onInput={(event) => setEmail(event.currentTarget.value)}
  autocomplete="email"
/>
```

This is a controlled input in the platform sense: the DOM value comes from the signal. Because the signal is only read by this input's `value` expression, typing updates that input and nothing else. The order summary does not re-render.

## Errors are derived, not stored

```tsx
const errors = createMemo(() => ({
  name: name().trim().length >= 2 ? "" : "Tell us who the order is for.",
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email())
    ? ""
    : "A valid email keeps the confirmation together.",
  phone: phone().trim().length >= 7 ? "" : "A phone number helps us confirm pickup.",
  pickupDate: pickupDate() ? "" : "Choose a pickup date.",
}));

const isValid = createMemo(() =>
  Object.values(errors()).every((message) => message === ""),
);
```

If you stored `errors` in a signal and updated it from an effect, you would have two sources of truth: the field value and the error string. The memo keeps one.

The trade-off is that the whole errors object recomputes when any field changes. That is fine for five fields. For a form with two hundred fields, split the memo per field or use a schema library and derive per-field results.

## Show errors only after an attempt

Nobody wants to be told their name is invalid before they type.

```tsx
const [submitted, setSubmitted] = createSignal(false);

<Show when={submitted() && errors().name}>
  <em class="field-error">{errors().name}</em>
</Show>
```

The submit handler sets `submitted` first, then checks `isValid()`:

```tsx
async function handleSubmit(event: SubmitEvent) {
  event.preventDefault();
  setSubmitted(true);
  if (!isValid() || cart.items.length === 0) return;

  setStatus("submitting");

  const customer: OrderDraft = {
    name: name().trim(),
    email: email().trim(),
    phone: phone().trim(),
    pickupDate: pickupDate(),
    notes: notes().trim(),
  };

  try {
    const order = await placeOrder(
      cart.items.map((item) => ({ ...item })),
      cartSubtotal(),
      customer,
    );
    clearCart();
    setPlaced(order);
    setStatus("idle");
    window.scrollTo({ top: 0, behavior: "auto" });
  } catch {
    setStatus("error");
  }
}
```

`setSubmitted(true)` is a write from an event handler, so it is allowed. The validation is a read. The order API is an external boundary. The cart is cleared only after the order resolves.

## Confirmation without a route

The order confirmation is a `<Show>` branch, not a second page:

```tsx
<Show
  when={!placed()}
  fallback={<OrderConfirmation order={placed()!} />}
>
  <Show
    when={cart.items.length > 0}
    fallback={<EmptyCart />}
  >
    <OrderForm />
  </Show>
</Show>
```

Why not a route? Because the order is not addressable yet. There is no server record to reload. If the user refreshes, the confirmation disappears and the empty cart state is honest. When the order API becomes real, a `/order/:id` route with a loader is the right next move.

::BlogAlert{type="warning"}
The order API in this app is a local promise. It does not charge a card, write to a database, or send an email. The confirmation copy says so. Do not ship a demo order form to a bakery without swapping that boundary for a real, authenticated endpoint.
::

## Where actions fit

When the order API is real, this is the point to reach for `action`:

```ts
const submitOrder = action(function* (customer: OrderDraft) {
  const order = yield placeOrder(cart.items, cartSubtotal(), customer);
  setPlaced(order);
  clearCart();
});
```

An action is for imperative work whose writes cross an async gap. Optimistic stores go further: show the expected order immediately, then reconcile with the server or revert on failure. The bakery does not need that yet. The current form is deliberately boring.

## Accessibility details

The form handles the basics:

- every input has a `<label>` and a `name`;
- `aria-invalid` is `"true"` only when an error is visible;
- the error text is next to the field, not in a toast;
- the submit button is disabled while the request is in flight;
- the confirmation and error message are real text, not colour alone.

The next step is focus management: move focus to the first invalid field after a failed submit, and to the confirmation heading after a successful one. The code is ready for it.

## Checkpoint

- One signal per field is enough for a small form.
- Derive errors; do not store them.
- Show errors after the first submit attempt.
- Clear the cart only after the order resolves.
- A local confirmation state is honest until the order is addressable on the server.

## Do it yourself

1. Add a “serving size” select with `Cakes`/`Cupcakes`/`Pastries` and validate it.
2. Focus the first invalid input after a failed submit.
3. Move `placeOrder` to `action` and show the submitting state through `isPending`.

## Files touched

- `apps/christ-cakes/src/pages/Checkout.tsx`
- `apps/christ-cakes/src/lib/cart.ts`

Next, the final pass: focus, motion, and shipping the build.

## Why Phantom

I've been working in crypto since 2018, most recently in the [Stacks ecosystem](http://stacks.co/). There I was Engineering Lead at [Leather](https://leather.io), a cryptocurrency wallet supporting Stacks and Bitcoin.

The Stacks project has been struggling, and interest has declined over the years. I'm eager to help build a more widely used wallet, where features and improvements can have a real impact on thousands of users. I want to work closely with a skilled team of engineers and product designers. Phantom leads the way in wallet design, and I'd like to contribute.

## Recent work

Here are two examples of my work at Leather. The first covers a reusable approval flow component API. The second looks at key management and signing within the wallet.

### Approval flows

One of the main ways people interact with a browser extension wallet is through approval pop-ups. These windows ask users to authorize a request from an app, such as sharing account information, signing a message, or signing a transaction.

Leather's approval flows had evolved through several design iterations as new requests were added. Over time, they began to use slightly different layouts and UI patterns, which made them harder to maintain. We wanted to give users a consistent experience and give engineers reusable components for building new flows.

The scope was the frame around each approval request. We wanted to avoid making assumptions about the content each flow would display. We kept the shared elements to a header, a description of the request and its origin, and actions for the user.

<figure class="mode-scrubber">
  <div
    class="mode-scrubber__viewport"
    data-mode-scrubber
    role="slider"
    tabindex="0"
    aria-label="Reveal the dark-mode Connect App request"
    aria-valuemin="0"
    aria-valuemax="100"
    aria-valuenow="50"
  >
    <img
      class="mode-scrubber__layer"
      src="/phantom-job-application/media/connect-app-light.png"
      width="1004"
      height="1736"
      loading="lazy"
      alt="Leather’s light-mode Connect App request, showing the selected account, requested permissions, and Deny and Confirm buttons"
    />
    <img
      class="mode-scrubber__layer mode-scrubber__layer--dark"
      src="/phantom-job-application/media/connect-app-dark.png"
      width="1004"
      height="1736"
      loading="lazy"
      alt=""
      aria-hidden="true"
    />
    <span class="mode-scrubber__divider" aria-hidden="true"></span>
  </div>
</figure>

I used the compound component pattern, using a context for shared behavior. Engineers could assemble each approval flow from the pieces needed, while reusing the same styling and animations.

```tsx
<Approver requester={request.url}>
  <Approver.Header title="Sign a Bitcoin transaction" />

  <Approver.Section>
    <BitcoinTransactionDetails tx={tx} />
  </Approver.Section>

  <Approver.Section>
    <CustomComponentSpecificToThisFlow />
  </Approver.Section>

  <Approver.Advanced>
    <NonCriticalOptionallyRevealedExtraDetailsAboutTx />
  </Approver.Advanced>

  <Approver.Actions>
    <Button onClick={() => cancelFlow()}>Cancel</Button>
    <Button onClick={() => broadcastTransaction()}>Approve</Button>
  </Approver.Actions>
</Approver>
```

This approach took inspiration from libraries like Radix, which give developers room to compose components around their own requirements. A more terse API e.g

> `<Approver loadsOfOtherPropsToConfigureEverything={orAConfigObject} />`

would've made the markup more minimal, at the cost of making future flows harder to accommodate with upfront assumption-making.

In practice, other engineers were able to build new approval flows with very little additional styling. This pattern was used successfully throughout our suite of approval flows, leaving the product with a much more consistent feel.

<figure>
  <video src="/media/approval-flow-demo.mp4" controls playsinline preload="metadata" width="1920" height="1068" aria-labelledby="approval-demo-caption"></video>
  <figcaption id="approval-demo-caption">Early demo of the Connect flow. We later made its animation more elastic.</figcaption>
</figure>

### Key signing

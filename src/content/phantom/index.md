<h2 class="phantom-heading">Why Phantom <img src="/phantom-application/media/phantom-logo.svg" alt="" aria-hidden="true" /></h2>

I've been working in crypto since 2018, most recently in the [Stacks ecosystem](http://stacks.co/). There I was Engineering Lead at [Leather](https://leather.io), a cryptocurrency wallet supporting Stacks and Bitcoin.

The Stacks project has been struggling, and interest has declined over the years. I'm eager to help build a more widely used wallet, where features and improvements can have a real impact on thousands of users. I want to work closely with a skilled team of engineers and product designers. Phantom leads the way in wallet design, and I'd like to contribute.

## Recent work

Here are two examples of my work at Leather. The first covers a reusable approval flow component API. The second looks at key management and signing within the wallet.

### Approval flows

One of the main ways people interact with a browser extension wallet is through approval pop-ups initiated by apps. These pop-ups ask users to authorize a request from an app, such as sharing account information, signing a message, or signing a transaction, much the same as Phantom.

Leather’s approval flows had grown independently as new requests were added. Similar requests ended up with different layouts and interaction patterns, making the experience harder to maintain and new flows slower to build.

I worked with product design to define a shared approval pattern. We standardized the request header, explanation, app origin, and approval actions, while leaving each flow room to display its own details. We wanted to make as few assumptions as possible about the content of each request, so we standardized only the frame around it: a header, a description of the request and its origin, and actions for the user.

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
      src="/phantom-application/media/connect-app-light.png"
      width="1004"
      height="1736"
      loading="lazy"
      alt="Leather’s light-mode Connect App request, showing the selected account, requested permissions, and Deny and Confirm buttons"
    />
    <img
      class="mode-scrubber__layer mode-scrubber__layer--dark"
      src="/phantom-application/media/connect-app-dark.png"
      width="1004"
      height="1736"
      loading="lazy"
      alt=""
      aria-hidden="true"
    />
    <span class="mode-scrubber__divider" aria-hidden="true"></span>
  </div>
</figure>

I used the compound component pattern, using a context for shared behavior. Engineers could assemble each approval flow from the components needed, while reusing the same styling and animations.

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

The pattern gave users a more consistent approval experience while letting each flow explain its own request. Engineers could build new flows by composing shared components, with little custom styling.

<figure>
  <video src="/media/approval-flow-demo.mp4" controls playsinline preload="metadata" width="1920" height="1068" aria-labelledby="approval-demo-caption"></video>
  <figcaption id="approval-demo-caption">Early demo of the Connect flow. We later made its animation more elastic.</figcaption>
</figure>

### Key signing evolution

When I joined the project in around 2022, Leather was a Stacks-only wallet that supported a single mnemonic. As the wallet evolved with the ecosystem, we added Ledger hardware wallet support, Bitcoin Native SegWit (single address use), then Taproot, then clean address generation, then multiple mnemonics. Each new requirement revealed a new way the original design needed to adapt.

When I integrated Ledger support, I had to work out how account-level extended public keys would fit into a wallet that derived key information from the root keychain.

I wanted the wallet to read key information the same way regardless of where the keys came from. We couldn't assume we'd have direct access to a private key, especially if we later needed to support multisig or MPC wallets.

That led me to separate the information Leather needed to derive addresses from the mechanism it used to sign. Software and Ledger accounts could both expose an account-level extended public key, so the rest of the wallet could work with either in the same way. When signing, Leather could hand the request to the signer specific to that account.

We stored key information in a dictionary indexed by fingerprint and derivation path, following a format inspired by [BIP-388](https://bips.dev/388/). 

```js
{ 
  keychains: {
    // 4 account-level keychains, 2 mainnet, 2 testnet
    "deadbeef/84'/0'/0'": { xpub: "xpub...", ...otherMetadata },
    "deadbeef/84'/0'/1'": { xpub: "xpub...", ...otherMetadata },
    "deadbeef/84'/1'/0'": { xpub: "xpub...", ...otherMetadata },
    "deadbeef/84'/1'/1'": { xpub: "xpub...", ...otherMetadata } 
  }
}
```

In this example, `deadbeef` refers to the root key by fingerprint, `84'` denotes Native SegWit and `0'` denotes mainnet. Another store, keyed by fingerprint held the wallet level info, like whether it were a hardware or software key. 

In practice, Leather could use the same stored public key information for everyday wallet operations across software and Ledger accounts. For software accounts, this also meant we could derive addresses on unlock without going back to the root private key each time. If we needed to support another way of signing later, the rest of the wallet could keep working with the same account model.

By deriving addresses from stored extended public keys, we removed the need for the address derivation code to handle private key material. When an account needed to sign, Leather handed the request to that account’s signer. This reduced the number of code paths that handled private keys and made it easier to reason about where that material was used.

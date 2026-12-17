import test from "node:test";
import assert from "node:assert/strict";
import { collectParentContext, findFocalPost, getPostTextNodes, getReplyTargetId, replyContextPayload, recoverFocalCaption } from "../core/post-context.js";

function articleFixture() {
  const author = {};
  const article = {
    candidates: [],
    statusLinks: [],
    querySelector(selector) { return selector === '[data-testid="User-Name"]' ? author : null; },
    querySelectorAll(selector) {
      if (selector === '[lang], [dir="auto"]') return this.candidates;
      if (selector === 'a[href*="/status/"]') return this.statusLinks;
      if (selector === '[data-testid="tweetText"]') return this.textNodes || [];
      return this.quote ? [this.quote] : [];
    },
  };
  const text = (innerText, { metadata = false, children = [] } = {}) => ({
    innerText,
    closest: (selector) => selector === "article" ? article : metadata ? author : null,
    querySelector: () => null,
    contains: (node) => children.includes(node),
  });
  const statusLink = (id, timestamp = false) => ({
    pathname: `/author/status/${id}`,
    closest: () => article,
    querySelector: () => timestamp ? {} : null,
  });
  return { article, text, statusLink };
}

test("fallback keeps the blue-tick caption and drops author metadata and nested duplicates", () => {
  const { article, text } = articleFixture();
  const span = text("GUYSSS, I GOT MY BLUE TICK!! 💙");
  const caption = text(span.innerText, { children: [span] });
  const profileLabel = text("Abhigyan Jha");
  const closest = profileLabel.closest;
  profileLabel.closest = (selector) => selector === 'a[href]' ? {} : closest(selector);
  article.candidates = [text("Abhigyan Jha", { metadata: true }), profileLabel, caption, span];

  assert.deepEqual(getPostTextNodes(article, undefined, "Abhigyan Jha"), { main: [caption], quoted: [] });
});

test("recovers a main caption even when only the embedded quote has a tweetText marker", () => {
  const { article, text } = articleFixture();
  const caption = text("This is what I was waiting for");
  const quoted = text("Your account is now verified.");
  article.quote = {
    closest: () => article,
    matches: () => false,
    contains: (node) => node === quoted,
    querySelector: () => ({}),
  };
  article.candidates = [caption, quoted];
  article.textNodes = [quoted];

  assert.deepEqual(getPostTextNodes(article), { main: [caption], quoted: [quoted] });
});

test("an unlinked focal post keeps its identity when the quote has a timestamp link", () => {
  const focal = articleFixture();
  const reply = articleFixture();
  const quoteLink = focal.statusLink("789", true);
  focal.article.statusLinks = [quoteLink];
  focal.article.quote = {
    closest: () => focal.article,
    matches: () => true,
    contains: (node) => node === quoteLink,
  };
  reply.article.statusLinks = [reply.statusLink("1234", true)];

  assert.equal(findFocalPost([focal.article, reply.article], "123"), focal.article);
  assert.equal(findFocalPost([focal.article, reply.article], "1234"), reply.article);
});

test("nested reply keeps the root post, direct parent, and earlier attachment", () => {
  const root = articleFixture();
  const parent = articleFixture();
  const focal = articleFixture();
  const unrelated = articleFixture();
  root.article.textNodes = [root.text("Antigravity /swarm runs five tasks in one chat")];
  parent.article.textNodes = [parent.text("Hope the quota does not hit mid-build")];
  unrelated.article.textNodes = [unrelated.text("Reply below the selected post")];
  const imageUrl = "https://pbs.twimg.com/media/swarm.jpg";
  const rootQuery = root.article.querySelector.bind(root.article);
  root.article.querySelector = (selector) => selector.includes("tweetPhoto")
    ? { src: imageUrl, getAttribute: () => "Antigravity /swarm" }
    : rootQuery(selector);

  const result = collectParentContext(
    [root.article, parent.article, focal.article, unrelated.article],
    focal.article,
    (node) => node.innerText,
  );
  assert.equal(result.count, 2);
  assert.match(result.text, /\/swarm runs five tasks[\s\S]+quota does not hit/);
  assert.doesNotMatch(result.text, /Reply below/);
  assert.equal(replyContextPayload({ text: "Rate-limited at step 4 of 5", parentImageUrl: result.imageUrl }).imageUrl, imageUrl);
});

test("opening the reply popup keeps the original status target", () => {
  const id = "2131017026017919263";
  assert.equal(getReplyTargetId(`/author/status/${id}`), id);
  assert.equal(getReplyTargetId("/compose/post", `?in_reply_to=${id}`), id);
  assert.equal(getReplyTargetId("/compose/post"), null);
  assert.equal(getReplyTargetId("/home", `?in_reply_to=${id}`), null);
});

test("recovers the Jensen caption only from metadata for the current post", () => {
  const caption = "Whenever life gets stressful, just remember Jensen Huang";
  const metadata = {
    authorName: "Syed Khaliq Hussain",
    authorHandle: "KhaliqHussainnn",
    postId: "2131018600332841284",
    title: `Syed Khaliq Hussain on X: "${caption}" / X`,
    metadataUrl: "https://x.com/KhaliqHussainnn/status/2131018600332841284",
  };
  assert.equal(recoverFocalCaption(metadata.authorName, metadata), caption);
  assert.equal(recoverFocalCaption("Actual text from the page", metadata), "Actual text from the page");
  assert.equal(recoverFocalCaption(metadata.authorName, { ...metadata, postId: "99" }), "");
});

test("an unloaded focal image cannot be replaced by a parent's image", () => {
  const payload = replyContextPayload({hasImage:true, images:[], parentImageUrl:"https://pbs.twimg.com/media/parent.jpg"});
  assert.deepEqual(payload.imageUrls, []);
});

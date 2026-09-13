import assert from "node:assert/strict";
import { renderHeadline } from "../../src/lib/headline";

export const tests: Array<[string, () => void]> = [
  ["keeps bare <em> tags", () => {
    assert.equal(renderHeadline("Fast. <em>Finally.</em>"), "Fast. <em>Finally.</em>");
  }],
  ["escapes script tags", () => {
    assert.equal(renderHeadline("<script>alert(1)</script>"), "&lt;script&gt;alert(1)&lt;/script&gt;");
  }],
  ["escapes <em> with attributes, so no event handlers get through", () => {
    assert.equal(renderHeadline('<em onmouseover="x()">hi</em>'), "&lt;em onmouseover=&quot;x()&quot;&gt;hi</em>");
  }],
  ["escapes ampersands and quotes", () => {
    assert.equal(renderHeadline(`Smith & "Sons"`), "Smith &amp; &quot;Sons&quot;");
  }],
];

/**
 * Browser translation (Chrome, Edge) and some extensions replace the text nodes React rendered. When React later removes
 * such a node, or inserts something before it, the browser throws NotFoundError and the whole page is lost, with
 * everything typed in it (client report 2026-12-22, ADR-0083). Only in that case: the removal is skipped (the node is
 * already gone) and the insertion goes to the end of the parent. Every other call reaches the browser unchanged.
 */
export function installForeignDomGuard(proto: Node = Node.prototype): void {
  const { insertBefore, removeChild } = proto
  proto.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child instanceof Node && child.parentNode !== this) {
      console.warn('[dom] skipped removing a node that something outside the app already moved', child)
      return child
    }
    return removeChild.call(this, child) as T
  }
  proto.insertBefore = function <T extends Node>(this: Node, node: T, before: Node | null): T {
    if (before instanceof Node && before.parentNode !== this) {
      console.warn('[dom] inserted at the end: something outside the app moved the next node', before)
      return insertBefore.call(this, node, null) as T
    }
    return insertBefore.call(this, node, before) as T
  }
}

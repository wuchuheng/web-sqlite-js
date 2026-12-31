---
search: false
---

# Markdown Extension Examples

Compare the Markdown input with the VitePress output for syntax highlighting and custom containers.

## Syntax Highlighting

VitePress uses [Shiki](https://github.com/shikijs/shiki) for syntax highlighting. In the opening code fence, `js` selects JavaScript and `{4}` highlights the fourth line of code, which contains `msg`.

**Input**

````md
```js{4}
export default {
  data () {
    return {
      msg: 'Highlighted!'
    }
  }
}
```
````

**Output**

```js{4}
export default {
  data () {
    return {
      msg: 'Highlighted!'
    }
  }
}
```

## Custom Containers

Use `info`, `tip`, `warning`, or `danger` for a visible callout. Use `details` for a collapsible block. Expand it in the output to see the text inside.

**Input**

```md
::: info
This is an info box.
:::

::: tip
This is a tip.
:::

::: warning
This is a warning.
:::

::: danger
This is a dangerous warning.
:::

::: details
This is a details block.
:::
```

**Output**

::: info
This is an info box.
:::

::: tip
This is a tip.
:::

::: warning
This is a warning.
:::

::: danger
This is a dangerous warning.
:::

::: details
This is a details block.
:::

## More

See the VitePress documentation for the [full list of Markdown extensions](https://vitepress.dev/guide/markdown).

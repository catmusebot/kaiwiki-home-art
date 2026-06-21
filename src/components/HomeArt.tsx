import type {
  QuartzComponent,
  QuartzComponentConstructor,
  QuartzComponentProps,
} from "@quartz-community/types"
import style from "./styles/home-art.scss"
// @ts-expect-error - inline script import handled by Quartz bundler
import script from "./scripts/home-art.inline.ts"

const HomeArt = (): QuartzComponent => {
  const Component: QuartzComponent = ({ displayClass, fileData }: QuartzComponentProps) => {
    if (fileData.slug !== "index") return null

    return (
      <div
        class={["kaiwiki-home-art", displayClass].filter(Boolean).join(" ")}
        data-seed="kaiwiki-field-v1"
        aria-hidden="true"
      />
    )
  }

  Component.css = style
  Component.afterDOMLoaded = script
  return Component
}

export default HomeArt satisfies QuartzComponentConstructor

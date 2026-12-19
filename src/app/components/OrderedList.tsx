import React from "react"
import styles from "./ordered-list.module.css"

export function OrderedList({ children }: { children: React.ReactNode }) {
  return (
    <ol className={styles.wrapper}>
      {React.Children.map(children, (child) =>
        React.isValidElement<{ children?: React.ReactNode }>(child) ? (
          <li className={styles.item}>
            <div>{child.props.children}</div>
          </li>
        ) : null
      )}
    </ol>
  )
}

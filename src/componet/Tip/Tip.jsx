import React, { forwardRef, useImperativeHandle, useRef, useState } from "react"
import "./tip.scss"

let Tip = forwardRef((props, ref) => {
  let [content, setContent] = useState("")
  let [isShow, setIsShow] = useState(false)
  let timeoutRef = useRef(null)

  useImperativeHandle(ref, () => ({
    tip(_content, time = 3000) {
      if (_content === "" || _content === undefined || _content === null) {
        return
      }
      setContent(_content)
      setIsShow(true)

      timeoutRef.current = setTimeout(() => {
        setContent("")
        setIsShow(false)
      }, time)
    },
  }))

  return <>{isShow && <div className="tip">{content}</div>}</>
})

export default Tip

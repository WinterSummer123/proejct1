import React, { forwardRef, useImperativeHandle, useState } from "react";
import styled from "./loading.module.scss";
import loadingImg from "./loading.gif";

let Loading = forwardRef((props, ref) => {
  const [show, setShow] = useState(false);
  useImperativeHandle(ref, () => ({
    show: function () {
      setShow(true);
    },
    hide: function () {
      setShow(false);
    },
  }));

  return show ? (
    <div className={styled.loading}>
      <img src={loadingImg} alt="" />
    </div>
  ) : null;
});

export default Loading;

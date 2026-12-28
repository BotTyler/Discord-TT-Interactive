import React, { forwardRef, useImperativeHandle } from "react";
import { usePlayers } from "../PlayersContext/PlayersContext";
import { useAuthenticatedContext } from "../useAuthenticatedContext";
import { useMessageContext } from "./MessageContextProvider";
import { TOAST_LEVEL } from "./Toast";
export interface MessageInterface {
  userId: string;
  displayName: string;
  message: string;
  created: Date;
  type: string;
}

export const MessageHandler = forwardRef(function MessageHandler(_params: any, ref: any) {
  const defaultMessage: MessageInterface = {
    created: new Date(),
    displayName: "System",
    message: "Welcome to the chat! Feel free to chat just amongst the party or with everyone(use /all before the message).",
    type: "System",
    userId: "System",
  }
  const [allMessage, setAllMessages] = React.useState<MessageInterface[]>([defaultMessage]);
  const authContext = useAuthenticatedContext();
  const playersContext = usePlayers();
  const toastContext = useMessageContext();
  useImperativeHandle(ref, () => ({
    getAllMessage(): MessageInterface[] {
      return allMessage;
    },
  }));

  React.useEffect(() => {
    const event = new CustomEvent(`MessageAdd`, {
      detail: { val: allMessage },
    });
    window.dispatchEvent(event);
  }, [allMessage]);

  React.useEffect(() => {
    if (authContext.room === null) return;
    const handleMessageChange = (data: { message: MessageInterface }) => {
      const player = playersContext.getPlayer(authContext.user.id)!;
      if (player.isHost && data.message.type === "player") return; // host should not see player messages
      if (!player.isHost && data.message.type === "host") return; // players should not see host messages
      setAllMessages((prev) => {
        return [...prev, data.message];
      });

      toastContext.addToast(data.message.displayName, data.message.message, TOAST_LEVEL.NONE);
    };
    const onPlayerMessageAdd = authContext.room.onMessage("PlayerMessageAdd", handleMessageChange);
    const onHostMessageAdd = authContext.room.onMessage("HostMessageAdd", handleMessageChange);
    const onAllMessageAdd = authContext.room.onMessage("AllMessageAdd", handleMessageChange);

    return () => {
      onPlayerMessageAdd();
      onHostMessageAdd();
      onAllMessageAdd();
    };
  }, [authContext.room]);

  return <></>;
});

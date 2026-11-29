"use client"
import { useEffect } from "react"
import useActiveList from "./useActiveList"
import { getSocket } from "@/lib/socket"
import { useAuth } from "@/context/AuthContext"

/** Keeps the list of online user ids in sync with the server's presence events. */
const useActiveChannel = () => {
  const { set, add, remove } = useActiveList()
  const { status } = useAuth()

  useEffect(() => {
    const socket = getSocket()
    if (status !== "authenticated" || !socket) return

    const onList = (ids: string[]) => set(ids)
    const onOnline = (id: string) => add(id)
    const onOffline = (id: string) => remove(id)

    socket.on("presence:list", onList)
    socket.on("presence:online", onOnline)
    socket.on("presence:offline", onOffline)
    return () => {
      socket.off("presence:list", onList)
      socket.off("presence:online", onOnline)
      socket.off("presence:offline", onOffline)
    }
  }, [status, set, add, remove])
}
export default useActiveChannel

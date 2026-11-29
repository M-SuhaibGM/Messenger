"use client"
import {  usePathname } from "next/navigation";
import { useMemo } from "react";
import {HiChat} from "react-icons/hi"
import {HiArrowLeftOnRectangle,HiUsers} from "react-icons/hi2"
import useConversation from "./useConversation";
import { useAuth } from "@/context/AuthContext";




const useRoute = () => {
    const pathname=usePathname();

    const {conversationId}=useConversation();
    const {logout}=useAuth();

    const routes=useMemo(() => [
        {
            label:'Chat',
            href:'/conversations',
            icons:HiChat,
            active:pathname==='/conversations' || !!conversationId
        },{

            label:'Users',
            href:'/users',
            icons:HiUsers,
            active:pathname==='/users'
        }, {
            label:'Logout',
            href:'#',
            onClick:() => logout(),
            icons:HiArrowLeftOnRectangle
        }
    ],[pathname,conversationId,logout])
  
    return routes
}
export default useRoute




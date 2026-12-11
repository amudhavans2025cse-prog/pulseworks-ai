import { io } from "socket.io-client"
import { API_URL } from "../api"

const socket = io(API_URL === "/" ? undefined : API_URL, {
  auth: {
    token: localStorage.getItem("token"),
  },
})      
export default socket
import { Outlet } from "react-router";
import Navbar from "./Navbar";



const HomeLayout = () =>{
    return(
        <>
            <Navbar/>
            <Outlet/>
        </>
    )
}

export default HomeLayout
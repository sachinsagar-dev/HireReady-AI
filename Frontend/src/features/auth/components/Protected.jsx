import { useAuth } from "../hooks/useAuth";
import { Navigate } from "react-router";
import AuthNav from "./AuthNav";

const Protected = ({children}) => {
    const { loading,user } = useAuth()


    if(loading){
        return (<main><h1>Loading...</h1></main>)
    }

    if(!user){
        return <Navigate to={'/'} replace />
    }
    
    return (
        <>
            <AuthNav />
            {children}
        </>
    )
}

export default Protected

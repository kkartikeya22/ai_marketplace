import React from 'react'
import PuffLoader from 'react-spinners/PuffLoader'
const Loading = () => {
    return (
        <div className="bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 flex justify-center items-center w-screen h-screen">
            <PuffLoader color="#60A5FA" loading={true} size={150} />
        </div>

    )
}

export default Loading
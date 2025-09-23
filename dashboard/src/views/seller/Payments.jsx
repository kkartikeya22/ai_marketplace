import React, { forwardRef, useEffect, useState } from 'react'
import { BsCurrencyDollar } from 'react-icons/bs'
import toast from 'react-hot-toast'
import moment from 'moment'
import { FixedSizeList as List } from 'react-window'
import { useSelector, useDispatch } from 'react-redux'
import { get_seller_payemt_details, send_withdrowal_request, messageClear } from '../../store/Reducers/PaymentReducer'
function handleOnWheel({ deltaY }) {
    console.log('handleOnWheel', deltaY)
}

const outerElementType = forwardRef((props, ref) => (
    <div ref={ref} onWheel={handleOnWheel} {...props} />
))

const Payments = () => {

    const [amount, setAmount] = useState(0)
    const dispatch = useDispatch()
    const { userInfo } = useSelector(state => state.auth)
    const { successMessage,
        errorMessage,
        loader,
        pendingWithdrows,
        successWithdrows,
        totalAmount,
        withdrowAmount,
        pendingAmount,
        availableAmount } = useSelector(state => state.payment)

    const Row = ({ index, style }) => {
        return (
            <div style={style} className='flex text-sm'>
                <div className='w-[25%] p-2 whitespace-nowrap'>{index + 1}</div>
                <div className='w-[25%] p-2 whitespace-nowrap'>${pendingWithdrows[index]?.amount}</div>
                <div className='w-[25%] p-2 whitespace-nowrap'>
                    <span className='py-[1px] px-[5px] bg-slate-700 text-blue-500 rounded-md text-xs'>{pendingWithdrows[index]?.status}</span>
                </div>
                <div className='w-[25%] p-2 whitespace-nowrap'>{moment(pendingWithdrows[index]?.createdAt).format('LL')}</div>
            </div>
        )
    }

    const Rows = ({ index, style }) => {
        return (
            <div style={style} className='flex text-sm'>
                <div className='w-[25%] p-2 whitespace-nowrap'>{index + 1}</div>
                <div className='w-[25%] p-2 whitespace-nowrap'>${successWithdrows[index]?.amount}</div>
                <div className='w-[25%] p-2 whitespace-nowrap'>
                    <span className='py-[1px] px-[5px] bg-slate-700 text-blue-500 rounded-md text-xs'>{successWithdrows[index]?.status}</span>
                </div>
                <div className='w-[25%] p-2 whitespace-nowrap'>{moment(successWithdrows[index]?.createdAt).format('LL')}</div>
            </div>
        )
    }

    useEffect(() => {
        dispatch(get_seller_payemt_details(userInfo._id))
    }, [])

    useEffect(() => {
        if (successMessage) {
            toast.success(successMessage)
            dispatch(messageClear())
        }
        if (errorMessage) {
            toast.error(errorMessage)
            dispatch(messageClear())
        }
    }, [errorMessage, successMessage])

    const sendRequest = (e) => {
        e.preventDefault()
        console.log(availableAmount - amount)
        if (availableAmount - amount > 10) {
            dispatch(send_withdrowal_request({ amount, sellerId: userInfo._id }))
            setAmount(0)
        } else {
            toast.error('insufficient balance')
        }
    }
    return (
        <div className="px-2 md:px-7 py-5">
  {/* --- Stat Cards --- */}
  <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
    {/* Total Sales */}
    <div className="flex justify-between items-center p-5 bg-gradient-to-r from-pink-50 to-rose-100 rounded-2xl shadow-md gap-3">
      <div className="flex flex-col justify-start items-start text-gray-700">
        <h2 className="text-lg font-bold">₹{totalAmount}</h2>
        <span className="text-sm font-normal">Total Sales</span>
      </div>
      <div className="w-[50px] h-[50px] rounded-full bg-pink-200 flex justify-center items-center text-xl shadow-inner">
        <BsCurrencyDollar className="text-pink-600" />
      </div>
    </div>

    {/* Available Amount */}
    <div className="flex justify-between items-center p-5 bg-gradient-to-r from-purple-50 to-violet-100 rounded-2xl shadow-md gap-3">
      <div className="flex flex-col justify-start items-start text-gray-700">
        <h2 className="text-lg font-bold">₹{availableAmount}</h2>
        <span className="text-sm font-normal">Available Amount</span>
      </div>
      <div className="w-[50px] h-[50px] rounded-full bg-violet-200 flex justify-center items-center text-xl shadow-inner">
        <BsCurrencyDollar className="text-violet-600" />
      </div>
    </div>

    {/* Withdrawal Amount */}
    <div className="flex justify-between items-center p-5 bg-gradient-to-r from-sky-50 to-cyan-100 rounded-2xl shadow-md gap-3">
      <div className="flex flex-col justify-start items-start text-gray-700">
        <h2 className="text-lg font-bold">₹{withdrowAmount}</h2>
        <span className="text-sm font-normal">Withdrawal Amount</span>
      </div>
      <div className="w-[50px] h-[50px] rounded-full bg-cyan-200 flex justify-center items-center text-xl shadow-inner">
        <BsCurrencyDollar className="text-cyan-600" />
      </div>
    </div>

    {/* Pending Amount */}
    <div className="flex justify-between items-center p-5 bg-gradient-to-r from-indigo-50 to-blue-100 rounded-2xl shadow-md gap-3">
      <div className="flex flex-col justify-start items-start text-gray-700">
        <h2 className="text-lg font-bold">₹{pendingAmount}</h2>
        <span className="text-sm font-normal">Pending Amount</span>
      </div>
      <div className="w-[50px] h-[50px] rounded-full bg-indigo-200 flex justify-center items-center text-xl shadow-inner">
        <BsCurrencyDollar className="text-indigo-600" />
      </div>
    </div>
  </div>

  {/* --- Withdrawal Request + Lists --- */}
  <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
    {/* Send Withdrawal Request */}
    <div className="bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50 text-gray-700 rounded-2xl p-6 shadow-md">
      <h2 className="text-lg font-semibold">Send Withdrawal Request</h2>
      <div className="py-5">
        <form onSubmit={sendRequest}>
          <div className="flex gap-3 flex-wrap">
            <input
              onChange={(e) => setAmount(e.target.value)}
              required
              value={amount}
              min="0"
              type="number"
              name="amount"
              className="px-3 md:w-[75%] py-2 rounded-lg border border-indigo-200 bg-white text-gray-700 outline-none focus:border-pink-400 focus:ring focus:ring-pink-100 transition"
            />
            <button
              disabled={loader}
              className="bg-gradient-to-r from-pink-400 to-purple-400 hover:scale-105 transform transition text-white rounded-lg px-4 py-2 text-sm shadow-md"
            >
              {loader ? "loading.." : "Submit"}
            </button>
          </div>
        </form>
      </div>

      <div>
        <h2 className="text-lg font-semibold pb-4">Pending Withdrawal Requests</h2>
        <div className="w-full overflow-x-auto rounded-lg border border-indigo-100">
          <div className="flex bg-indigo-100 uppercase text-xs min-w-[340px] rounded-t-lg font-semibold text-gray-700">
            <div className="w-[25%] p-2">No</div>
            <div className="w-[25%] p-2">Amount</div>
            <div className="w-[25%] p-2">Status</div>
            <div className="w-[25%] p-2">Date</div>
          </div>
          <List
            style={{ minWidth: "340px", overflowX: "hidden" }}
            className="List"
            height={350}
            itemCount={pendingWithdrows.length}
            itemSize={35}
            outerElementType={outerElementType}
          >
            {Row}
          </List>
        </div>
      </div>
    </div>

    {/* Success Withdrawal */}
    <div className="bg-gradient-to-br from-sky-50 via-indigo-50 to-purple-50 text-gray-700 rounded-2xl p-6 shadow-md">
      <h2 className="text-lg font-semibold pb-4">Success Withdrawals</h2>
      <div className="w-full overflow-x-auto rounded-lg border border-indigo-100">
        <div className="flex bg-indigo-100 uppercase text-xs min-w-[340px] rounded-t-lg font-semibold text-gray-700">
          <div className="w-[25%] p-2">No</div>
          <div className="w-[25%] p-2">Amount</div>
          <div className="w-[25%] p-2">Status</div>
          <div className="w-[25%] p-2">Date</div>
        </div>
        <List
          style={{ minWidth: "340px", overflowX: "hidden" }}
          className="List"
          height={350}
          itemCount={successWithdrows.length}
          itemSize={35}
          outerElementType={outerElementType}
        >
          {Rows}
        </List>
      </div>
    </div>
  </div>
</div>

    )
}

export default Payments
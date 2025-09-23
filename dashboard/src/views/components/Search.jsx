import React from 'react'

const Search = ({ setParPage, setSearchValue, searchValue }) => {
    return (
        <div className="flex justify-between items-center gap-4">
            <select
                onChange={(e) => setParPage(parseInt(e.target.value))}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-50 to-purple-100 border border-purple-200 text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-400 transition"
            >
                <option value="5">5</option>
                <option value="15">15</option>
                <option value="25">25</option>
            </select>

            <input
                onChange={(e) => setSearchValue(e.target.value)}
                value={searchValue}
                type="text"
                placeholder="🔍 Search..."
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-50 to-cyan-100 border border-cyan-200 text-gray-700 placeholder-gray-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 transition w-48"
            />
        </div>

    )
}

export default Search
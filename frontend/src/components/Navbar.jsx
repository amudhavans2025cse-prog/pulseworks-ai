import { Link, useSearchParams } from "react-router";

const Navbar = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchValue = searchParams.get("q") ?? "";

  const handleSearchChange = (event) => {
    const value = event.target.value;

    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams);
      if (value) {
        nextParams.set("q", value);
      } else {
        nextParams.delete("q");
      }
      return nextParams;
    }, { replace: true });
  };

  return (
    <header className="grid h-[84px] grid-cols-[minmax(0,1fr)_minmax(220px,400px)_minmax(0,1fr)] items-center border-b border-[#929db0] bg-[#edf1f7] px-6 max-sm:flex max-sm:h-auto max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:py-4">
      <Link
        to="/"
        className="justify-self-start text-[22px] font-bold text-[#203b5e] no-underline max-sm:text-xl"
      >
        PulseWorks
      </Link>
      <label className="w-full">
        <span className="sr-only">Search users or tasks</span>
        <input
          type="search"
          value={searchValue}
          onChange={handleSearchChange}
          placeholder="Search"
          className="h-[50px] w-full rounded-md border-2 border-[#929db0] bg-white px-4 text-base text-zinc-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#203b5e]"
        />
      </label>
      <span aria-hidden="true" />
    </header>
  );
};

export default Navbar;
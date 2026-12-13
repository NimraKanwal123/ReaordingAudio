Why not useState?
The important difference:
useRef | useState |
---------|----------|
Stores a value without causing a re-render | Stores a value and causes a re-render when updated |
Access value using .current | Access value directly |
Useful for objects and values needed across renders | Useful for values that affect UI |

One important point: useRef also preserves its value between renders. That's why these three values don't disappear whenever your React component re-renders.

- In a `useEffect`, `return () => ...` registers a cleanup function; React runs it when a dependency changes or the component unmounts.

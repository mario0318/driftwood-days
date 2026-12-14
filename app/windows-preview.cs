using System;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Threading;

internal static class WindowsPreview
{
    [StructLayout(LayoutKind.Sequential)]
    private struct Rect { public int Left, Top, Right, Bottom; }

    [DllImport("user32.dll")] private static extern bool IsWindow(IntPtr window);
    [DllImport("user32.dll")] private static extern IntPtr GetParent(IntPtr window);
    [DllImport("user32.dll", SetLastError = true)] private static extern IntPtr SetParent(IntPtr child, IntPtr parent);
    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] private static extern IntPtr GetStyle(IntPtr window, int index);
    [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] private static extern IntPtr SetStyle(IntPtr window, int index, IntPtr style);
    [DllImport("user32.dll")] private static extern bool GetClientRect(IntPtr window, out Rect rect);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int width, int height, uint flags);
    [DllImport("user32.dll")] private static extern IntPtr GetWindowDpiAwarenessContext(IntPtr window);
    [DllImport("user32.dll")] private static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);

    private static bool ParseHandle(string text, out IntPtr handle)
    {
        ulong value;
        bool valid = ulong.TryParse(text, NumberStyles.None, CultureInfo.InvariantCulture, out value);
        handle = valid ? new IntPtr(unchecked((long)value)) : IntPtr.Zero;
        return handle != IntPtr.Zero;
    }

    private static int Main(string[] args)
    {
        IntPtr child, parent;
        if (args.Length != 2 || !ParseHandle(args[0], out child) || !ParseHandle(args[1], out parent)
            || child == parent || !IsWindow(child) || !IsWindow(parent)) return 2;

        IntPtr context = GetWindowDpiAwarenessContext(parent);
        if (context != IntPtr.Zero) SetThreadDpiAwarenessContext(context);

        const int styleIndex = -16;
        const long popup = 0x80000000L;
        const long childStyle = 0x40000000L;
        long style = GetStyle(child, styleIndex).ToInt64();
        SetStyle(child, styleIndex, new IntPtr((style & ~popup) | childStyle));
        SetParent(child, parent);
        if (GetParent(child) != parent) return 3;

        const uint noActivate = 0x0010, noZOrder = 0x0004, frameChanged = 0x0020;
        int width = -1, height = -1;
        bool attached = false;
        while (IsWindow(parent) && IsWindow(child) && GetParent(child) == parent)
        {
            Rect bounds;
            if (!GetClientRect(parent, out bounds)) break;
            int nextWidth = bounds.Right - bounds.Left, nextHeight = bounds.Bottom - bounds.Top;
            if (nextWidth != width || nextHeight != height)
            {
                if (!SetWindowPos(child, IntPtr.Zero, 0, 0, nextWidth, nextHeight,
                    noActivate | noZOrder | (attached ? 0 : frameChanged))) return 4;
                width = nextWidth;
                height = nextHeight;
            }
            if (!attached) { Console.WriteLine("attached"); attached = true; }
            Thread.Sleep(150);
        }
        return attached ? 0 : 5;
    }
}

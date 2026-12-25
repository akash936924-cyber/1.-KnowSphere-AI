import ast
import operator
from datetime import datetime, timedelta, timezone

_OPS = {
    ast.Add: operator.add, ast.Sub: operator.sub,
    ast.Mult: operator.mul, ast.Div: operator.truediv,
    ast.Mod: operator.mod, ast.Pow: operator.pow, ast.USub: operator.neg,
}

def _eval(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.BinOp) and type(node.op) in _OPS:
        right = _eval(node.right)
        if isinstance(node.op, ast.Pow) and abs(right) > 100:
            raise ValueError("power too big")
        return _OPS[type(node.op)](_eval(node.left), right)
    if isinstance(node, ast.UnaryOp) and type(node.op) in _OPS:
        return _OPS[type(node.op)](_eval(node.operand))
    raise ValueError("unsupported")

def calculator(expression: str) -> str:
    """Calculate a math expression like '123 * 456' or '(10 + 5) / 3'.
    Supports + - * / % and **. Use this for any arithmetic."""
    print(f"[TOOL] calculator({expression!r})")
    try:
        return str(_eval(ast.parse(expression, mode="eval").body))
    except Exception:
        return "Invalid expression"

def get_current_time() -> str:
    """Get the current date and time in India (IST)."""
    print("[TOOL] get_current_time()")
    ist = timezone(timedelta(hours=5, minutes=30))
    return datetime.now(ist).strftime("%A, %d %B %Y, %I:%M %p IST")

import calendar


def working_days_in_month(year: int, month: int) -> int:
    """统计该月周一至周五的天数（暂未扣除法定节假日）。"""
    c = calendar.Calendar()
    return sum(1 for d in c.itermonthdays2(year, month) if d[0] != 0 and d[1] < 5)


def month_workdays(year: int) -> list[int]:
    return [working_days_in_month(year, m) for m in range(1, 13)]

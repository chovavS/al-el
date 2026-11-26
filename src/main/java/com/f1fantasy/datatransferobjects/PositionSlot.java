package com.f1fantasy.datatransferobjects;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * One line of a top-10 form: "position N is currently assigned to driver X".
 * <p>
 * The JSP iterates over a typed list instead of building parameter names, which
 * keeps the page free of Java logic and safe against index mistakes.
 */
public final class PositionSlot implements Serializable {

    private static final long serialVersionUID = 1L;

    private static final int FIRST_POSITION = 1;
    private static final int LAST_POSITION = 10;

    private final int position;
    private final Integer selectedDriverId;

    public PositionSlot(int position, Integer selectedDriverId) {
        this.position = position;
        this.selectedDriverId = selectedDriverId;
    }

    /**
     * @param selectedDriverByPosition position to driver id, as already stored
     * @return exactly ten slots, so the form always shows positions 1 to 10
     */
    public static List<PositionSlot> build(Map<Integer, Integer> selectedDriverByPosition) {
        List<PositionSlot> slots = new ArrayList<>(LAST_POSITION);
        for (int position = FIRST_POSITION; position <= LAST_POSITION; position++) {
            slots.add(new PositionSlot(position, selectedDriverByPosition.get(position)));
        }
        return slots;
    }

    public int getPosition() {
        return position;
    }

    public Integer getSelectedDriverId() {
        return selectedDriverId;
    }
}

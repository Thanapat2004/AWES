<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Who may evaluate teachers
    |--------------------------------------------------------------------------
    |
    | By default only the ผู้อำนวยการ (supervisor whose teachers.position is
    | "ผู้อำนวยการ") scores, returns and finalizes evaluations; รองผู้อำนวยการ
    | can only read. Set to true if the school wants deputies to help evaluate.
    |
    */

    'director_position' => 'ผู้อำนวยการ',

    'deputies_can_evaluate' => (bool) env('EVALUATION_DEPUTIES_CAN_EVALUATE', false),

];
